import secrets
from datetime import datetime, timezone
from decimal import Decimal

from flask import current_app
from sqlalchemy import select

from app.extensions import db
from app.models import Address, Order, OrderItem, OrderStatusHistory, Product, ProductVariant
from app.utils.errors import ApiError, bad_request, conflict, not_found
from app.utils import validators as v

TRANSITIONS = {
    "Pending": {"Confirmed", "Cancelled"},
    "Confirmed": {"Shipped", "Cancelled"},
    "Shipped": {"Delivered"},
    "Delivered": set(),
    "Cancelled": set(),
}
CUSTOMER_CANCELLABLE = ("Pending", "Confirmed")
ORDER_STATUSES = tuple(TRANSITIONS)
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def money(value):
    return Decimal(value).quantize(Decimal("0.01"))


def delivery_charge_for(subtotal):
    """Free delivery only ABOVE the threshold: exactly ₹1,999 still pays the delivery charge."""
    config = current_app.config
    if subtotal <= 0 or subtotal > config["FREE_DELIVERY_THRESHOLD"]:
        return money(0)
    return money(config["DELIVERY_CHARGE"])


def calculate_totals(subtotal):
    subtotal = money(subtotal)
    delivery = delivery_charge_for(subtotal)
    return {"subtotal": subtotal, "deliveryCharge": delivery, "total": subtotal + delivery}


# ---------- Cart / order line resolution ----------

def parse_items(raw):
    """Validates the request lines. Only identifiers and quantities are read: prices are never accepted."""
    if not isinstance(raw, list) or not raw:
        raise bad_request("items must be a non-empty list.", {"items": "required"})
    if len(raw) > 50:
        raise bad_request("A bag can hold at most 50 different items.", {"items": "too_many"})
    parsed = []
    for index, item in enumerate(raw):
        if not isinstance(item, dict):
            raise bad_request(f"items[{index}] must be an object.", {"items": "invalid"})
        quantity = v.integer(item, "quantity", minimum=1, maximum=1000)
        variant_id = v.integer(item, "variantId", minimum=1, required=False)
        if variant_id is None:
            product_id = v.integer(item, "productId", minimum=1)
            size, colour = v.text(item, "size", max_len=20), v.text(item, "colour", max_len=50)
            variant = db.session.scalars(select(ProductVariant).where(ProductVariant.product_id == product_id, ProductVariant.size == size, ProductVariant.colour_name == colour)).first()
            variant_id = variant.id if variant else -(index + 1)  # unknown variant: reported as not_found below
        parsed.append((variant_id, quantity, item.get("key")))
    return parsed


def resolve_lines(parsed, *, lock):
    """Loads current prices and stock for the requested variants, optionally locking the rows (SELECT ... FOR UPDATE)."""
    max_qty = current_app.config["MAX_QUANTITY_PER_ITEM"]
    requested = {}
    for variant_id, quantity, key in parsed:
        entry = requested.setdefault(variant_id, {"quantity": 0, "key": key})
        entry["quantity"] += quantity

    ids = sorted(i for i in requested if i > 0)
    variants = {}
    if ids:
        stmt = select(ProductVariant).where(ProductVariant.id.in_(ids)).order_by(ProductVariant.id)  # consistent lock order avoids deadlocks
        if lock:
            stmt = stmt.with_for_update().execution_options(populate_existing=True)
        variants = {row.id: row for row in db.session.scalars(stmt)}
    products = {}
    product_ids = {row.product_id for row in variants.values()}
    if product_ids:
        products = {p.id: p for p in db.session.scalars(select(Product).where(Product.id.in_(product_ids)))}

    lines = []
    for variant_id, entry in requested.items():
        variant = variants.get(variant_id)
        product = products.get(variant.product_id) if variant else None
        if not variant or not product:
            lines.append({"variantId": variant_id if variant_id > 0 else None, "key": entry["key"], "quantity": entry["quantity"], "available": False,
                          "issues": ["not_found"], "stock": 0, "maxQuantity": 0, "variant": None, "product": None})
            continue
        stock = variant.stock_qty if product.is_active else 0
        limit = max(0, min(stock, max_qty))
        issues = []
        if not product.is_active:
            issues.append("unavailable")
        elif stock <= 0:
            issues.append("out_of_stock")
        elif entry["quantity"] > limit:
            issues.append("insufficient_stock")
        lines.append({"variantId": variant.id, "key": entry["key"], "productId": product.id, "name": product.name, "slug": product.slug,
                      "size": variant.size, "colour": variant.colour_name, "unitPrice": money(product.price),
                      "originalPrice": money(product.original_price) if product.original_price else None,
                      "quantity": entry["quantity"], "stock": stock, "maxQuantity": limit, "available": not issues, "issues": issues,
                      "variant": variant, "product": product})
    return lines


def public_line(line):
    adjusted = min(line["quantity"], line["maxQuantity"]) if line["maxQuantity"] > 0 else 0
    data = {k: line[k] for k in ("variantId", "key", "quantity", "stock", "maxQuantity", "available", "issues")}
    data["adjustedQuantity"] = adjusted
    if line.get("product"):
        data.update({"productId": line["productId"], "name": line["name"], "slug": line["slug"], "size": line["size"], "colour": line["colour"],
                     "unitPrice": float(line["unitPrice"]), "originalPrice": float(line["originalPrice"]) if line["originalPrice"] else None})
    return data


def validate_cart(raw_items):
    lines = resolve_lines(parse_items(raw_items), lock=False)
    subtotal = sum((line["unitPrice"] * min(line["quantity"], line["maxQuantity"]) for line in lines if line["maxQuantity"] > 0), Decimal("0"))
    totals = calculate_totals(subtotal)
    return {"items": [public_line(line) for line in lines],
            "totals": {"subtotal": float(totals["subtotal"]), "deliveryCharge": float(totals["deliveryCharge"]), "total": float(totals["total"]),
                       "itemCount": sum(min(l["quantity"], l["maxQuantity"]) for l in lines if l["maxQuantity"] > 0)},
            "rules": {"freeDeliveryThreshold": float(current_app.config["FREE_DELIVERY_THRESHOLD"]), "deliveryCharge": float(current_app.config["DELIVERY_CHARGE"]),
                      "maxQuantityPerItem": current_app.config["MAX_QUANTITY_PER_ITEM"]}}


# ---------- Orders ----------

def _record(order, status, note, actor_id):
    db.session.add(OrderStatusHistory(order_id=order.id, status=status, note=note, changed_by=actor_id))


def _new_order_number():
    for _ in range(10):
        number = f"BEE-{datetime.now(timezone.utc):%Y%m%d}-{''.join(secrets.choice(CODE_ALPHABET) for _ in range(6))}"
        if not db.session.scalar(select(Order.id).where(Order.order_number == number)):
            return number
    raise ApiError(500, "server_error", "Could not generate an order number. Please try again.")


def validate_shipping(data):
    shipping = data.get("shipping")
    if not isinstance(shipping, dict):
        raise bad_request("shipping details are required.", {"shipping": "required"})
    postal = v.text(shipping, "postalCode", max_len=10, field="PIN code")
    if not v.POSTAL_RE.match(postal):
        raise bad_request("Enter a valid 6-digit PIN code.", {"postalCode": "invalid"})
    return {
        "fullName": v.text(shipping, "fullName", max_len=100, min_len=2, field="Full name"),
        "phone": v.phone(shipping, "phone"),
        "email": v.email(shipping, "email") if shipping.get("email") else None,
        "line1": v.text(shipping, "line1", max_len=200, min_len=3, field="Address"),
        "line2": v.text(shipping, "line2", required=False, max_len=200),
        "city": v.text(shipping, "city", max_len=80, field="City"),
        "state": v.text(shipping, "state", max_len=80, field="State"),
        "postalCode": postal,
    }


def place_order(user, data):
    """Creates an order in ONE transaction: lock variants, validate stock, price on the server, deduct stock."""
    payment_method = data.get("paymentMethod")
    if payment_method not in ("cod", "demo"):
        raise bad_request("paymentMethod must be 'cod' or 'demo'.", {"paymentMethod": "invalid"})
    shipping = validate_shipping(data)
    parsed = parse_items(data.get("items"))

    try:
        lines = resolve_lines(parsed, lock=True)
        problems = [public_line(line) for line in lines if line["issues"]]
        if problems:
            raise conflict("Some items are no longer available in the quantity you chose.", "insufficient_stock", {"items": problems})

        totals = calculate_totals(sum((line["unitPrice"] * line["quantity"] for line in lines), Decimal("0")))
        order = Order(
            order_number=_new_order_number(), user_id=user.id, status="Pending", payment_method=payment_method,
            payment_status="demo_paid" if payment_method == "demo" else "pending",
            subtotal=totals["subtotal"], delivery_charge=totals["deliveryCharge"], total=totals["total"],
            shipping_name=shipping["fullName"], shipping_phone=shipping["phone"], shipping_email=shipping["email"],
            shipping_line1=shipping["line1"], shipping_line2=shipping["line2"], shipping_city=shipping["city"],
            shipping_state=shipping["state"], shipping_postal_code=shipping["postalCode"], shipping_country="India",
        )
        db.session.add(order)
        db.session.flush()
        for line in lines:
            line["variant"].stock_qty -= line["quantity"]
            db.session.add(OrderItem(order_id=order.id, product_id=line["productId"], variant_id=line["variantId"], product_name=line["name"],
                                     product_slug=line["slug"], size=line["size"], colour_name=line["colour"], unit_price=line["unitPrice"],
                                     quantity=line["quantity"], line_total=line["unitPrice"] * line["quantity"]))
        _record(order, "Pending", "Order placed", user.id)
        if data.get("saveAddress") is True:
            db.session.add(Address(user_id=user.id, full_name=shipping["fullName"], phone=shipping["phone"], line1=shipping["line1"], line2=shipping["line2"],
                                   city=shipping["city"], state=shipping["state"], postal_code=shipping["postalCode"]))
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return db.session.get(Order, order.id)


def _locked_order(order_id):
    return db.session.execute(select(Order).where(Order.id == order_id).with_for_update().execution_options(populate_existing=True)).scalar_one_or_none()


def _restore_stock_locked(order):
    """Adds each purchased quantity back to its exact variant. Guarded by orders.stock_restored so it can only happen once."""
    if order.stock_restored:
        return
    ids = sorted({item.variant_id for item in order.items if item.variant_id})
    if ids:
        variants = {row.id: row for row in db.session.scalars(select(ProductVariant).where(ProductVariant.id.in_(ids)).order_by(ProductVariant.id).with_for_update().execution_options(populate_existing=True))}
        for item in order.items:
            variant = variants.get(item.variant_id)
            if variant:  # skipped only if an admin deleted the variant after the order
                variant.stock_qty += item.quantity
    order.stock_restored = True


def cancel_order(order_id, actor, *, as_owner, reason=None):
    try:
        order = _locked_order(order_id)
        if order is None or (as_owner and order.user_id != actor.id):
            raise not_found("Order not found.")
        if order.status == "Cancelled":
            raise conflict("This order has already been cancelled.", "already_cancelled")
        if order.status not in CUSTOMER_CANCELLABLE:
            raise conflict(f"A {order.status.lower()} order can no longer be cancelled.", "not_cancellable")
        _restore_stock_locked(order)
        order.status, order.payment_status = "Cancelled", "cancelled"
        order.cancelled_at, order.cancel_reason = datetime.now(timezone.utc).replace(tzinfo=None), (reason or "Cancelled by customer" if as_owner else reason or "Cancelled by store")[:255]
        _record(order, "Cancelled", order.cancel_reason, actor.id)
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return db.session.get(Order, order_id)


def update_status(order_id, new_status, actor, note=None):
    """Admin status change, restricted to valid transitions. Cancelling goes through the same stock-safe path."""
    if new_status not in ORDER_STATUSES:
        raise bad_request(f"status must be one of: {', '.join(ORDER_STATUSES)}.", {"status": "invalid"})
    if new_status == "Cancelled":
        return cancel_order(order_id, actor, as_owner=False, reason=note)
    try:
        order = _locked_order(order_id)
        if order is None:
            raise not_found("Order not found.")
        if new_status not in TRANSITIONS[order.status]:
            raise conflict(f"An order cannot move from {order.status} to {new_status}.", "invalid_transition")
        order.status = new_status
        if new_status == "Delivered" and order.payment_method == "cod":
            order.payment_status = "paid"
        _record(order, new_status, (note or f"Marked {new_status.lower()}")[:255], actor.id)
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return db.session.get(Order, order_id)
