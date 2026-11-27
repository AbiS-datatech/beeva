from decimal import Decimal

from flask import current_app, jsonify
from sqlalchemy import case, func, select

from app.extensions import db
from app.models import Order, Product, ProductVariant, User
from . import admin_bp


@admin_bp.get("/stats")
def dashboard_stats():
    revenue = db.session.scalar(select(func.coalesce(func.sum(Order.total), 0)).where(Order.status != "Cancelled")) or Decimal(0)
    delivered_revenue = db.session.scalar(select(func.coalesce(func.sum(Order.total), 0)).where(Order.status == "Delivered")) or Decimal(0)
    by_status = dict(db.session.execute(select(Order.status, func.count(Order.id)).group_by(Order.status)).all())
    threshold = current_app.config["LOW_STOCK_THRESHOLD"]
    low = db.session.execute(
        select(ProductVariant, Product.name).join(Product, Product.id == ProductVariant.product_id)
        .where(ProductVariant.stock_qty <= threshold, Product.is_active.is_(True))
        .order_by(case((ProductVariant.stock_qty == 0, 1), else_=0), ProductVariant.stock_qty, ProductVariant.id).limit(40)  # low-but-available first, then sold out
    ).all()
    low_counts = db.session.execute(
        select(func.coalesce(func.sum(case((ProductVariant.stock_qty == 0, 0), else_=1)), 0), func.coalesce(func.sum(case((ProductVariant.stock_qty == 0, 1), else_=0)), 0))
        .join(Product, Product.id == ProductVariant.product_id).where(ProductVariant.stock_qty <= threshold, Product.is_active.is_(True))
    ).one()
    recent = db.session.scalars(select(Order).order_by(Order.id.desc()).limit(6)).all()
    return jsonify({"data": {
        "totals": {
            "products": db.session.scalar(select(func.count(Product.id))),
            "customers": db.session.scalar(select(func.count(User.id)).where(User.role == "customer")),
            "orders": db.session.scalar(select(func.count(Order.id))),
            "revenue": float(revenue), "deliveredRevenue": float(delivered_revenue),
        },
        "ordersByStatus": {status: by_status.get(status, 0) for status in ("Pending", "Confirmed", "Shipped", "Delivered", "Cancelled")},
        "lowStock": [{"variantId": v.id, "productId": v.product_id, "productName": name, "size": v.size, "colour": v.colour_name, "stockQty": v.stock_qty} for v, name in low],
        "lowStockThreshold": threshold, "lowStockCounts": {"low": int(low_counts[0]), "soldOut": int(low_counts[1])},
        "recentOrders": [{**o.to_dict(detail=False), "customer": o.shipping_name} for o in recent],
    }})
