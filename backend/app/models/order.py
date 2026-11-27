from app.extensions import db
from .user import iso


class WishlistItem(db.Model):
    __tablename__ = "wishlist_items"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    created_at = db.Column(db.DateTime, server_default=db.text("CURRENT_TIMESTAMP"))


class Address(db.Model):
    __tablename__ = "addresses"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    label = db.Column(db.String(40), nullable=False, default="Home")
    full_name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    line1 = db.Column(db.String(200), nullable=False)
    line2 = db.Column(db.String(200))
    city = db.Column(db.String(80), nullable=False)
    state = db.Column(db.String(80), nullable=False)
    postal_code = db.Column(db.String(10), nullable=False)
    country = db.Column(db.String(60), nullable=False, default="India")
    is_default = db.Column(db.Boolean, nullable=False, default=False)

    def to_dict(self):
        return {"id": self.id, "label": self.label, "fullName": self.full_name, "phone": self.phone, "line1": self.line1, "line2": self.line2,
                "city": self.city, "state": self.state, "postalCode": self.postal_code, "country": self.country, "isDefault": self.is_default}


class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    order_number = db.Column(db.String(30), nullable=False, unique=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="Pending")
    payment_method = db.Column(db.String(10), nullable=False)
    payment_status = db.Column(db.String(10), nullable=False, default="pending")
    subtotal = db.Column(db.Numeric(10, 2), nullable=False)
    delivery_charge = db.Column(db.Numeric(10, 2), nullable=False, default=0)
    total = db.Column(db.Numeric(10, 2), nullable=False)
    shipping_name = db.Column(db.String(100), nullable=False)
    shipping_phone = db.Column(db.String(20), nullable=False)
    shipping_email = db.Column(db.String(255))
    shipping_line1 = db.Column(db.String(200), nullable=False)
    shipping_line2 = db.Column(db.String(200))
    shipping_city = db.Column(db.String(80), nullable=False)
    shipping_state = db.Column(db.String(80), nullable=False)
    shipping_postal_code = db.Column(db.String(10), nullable=False)
    shipping_country = db.Column(db.String(60), nullable=False, default="India")
    cancelled_at = db.Column(db.DateTime)
    cancel_reason = db.Column(db.String(255))
    stock_restored = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, server_default=db.text("CURRENT_TIMESTAMP"))

    user = db.relationship("User")
    items = db.relationship("OrderItem", order_by="OrderItem.id", cascade="all, delete-orphan", passive_deletes=True)
    history = db.relationship("OrderStatusHistory", order_by="OrderStatusHistory.id", cascade="all, delete-orphan", passive_deletes=True)

    def to_dict(self, detail=True):
        data = {
            "id": self.id, "orderNumber": self.order_number, "status": self.status, "paymentMethod": self.payment_method,
            "paymentStatus": self.payment_status, "subtotal": float(self.subtotal), "deliveryCharge": float(self.delivery_charge),
            "total": float(self.total), "createdAt": iso(self.created_at), "itemCount": sum(item.quantity for item in self.items),
            "canCancel": self.status in ("Pending", "Confirmed"),
        }
        if detail:
            data.update({
                "shipping": {"fullName": self.shipping_name, "phone": self.shipping_phone, "email": self.shipping_email, "line1": self.shipping_line1,
                             "line2": self.shipping_line2, "city": self.shipping_city, "state": self.shipping_state,
                             "postalCode": self.shipping_postal_code, "country": self.shipping_country},
                "cancelledAt": iso(self.cancelled_at), "cancelReason": self.cancel_reason,
                "items": [item.to_dict() for item in self.items],
                "history": [{"status": entry.status, "note": entry.note, "createdAt": iso(entry.created_at)} for entry in self.history],
            })
        return data


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="SET NULL"))
    variant_id = db.Column(db.Integer, db.ForeignKey("product_variants.id", ondelete="SET NULL"))
    product_name = db.Column(db.String(160), nullable=False)
    product_slug = db.Column(db.String(180))
    size = db.Column(db.String(20), nullable=False)
    colour_name = db.Column(db.String(50), nullable=False)
    unit_price = db.Column(db.Numeric(10, 2), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    line_total = db.Column(db.Numeric(10, 2), nullable=False)

    def to_dict(self):
        return {"id": self.id, "productId": self.product_id, "variantId": self.variant_id, "name": self.product_name, "slug": self.product_slug,
                "size": self.size, "colour": self.colour_name, "unitPrice": float(self.unit_price), "quantity": self.quantity,
                "lineTotal": float(self.line_total)}


class OrderStatusHistory(db.Model):
    __tablename__ = "order_status_history"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    status = db.Column(db.String(20), nullable=False)
    note = db.Column(db.String(255))
    changed_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    created_at = db.Column(db.DateTime, server_default=db.text("CURRENT_TIMESTAMP"))
