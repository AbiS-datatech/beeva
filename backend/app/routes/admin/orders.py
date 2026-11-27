from math import ceil

from flask import jsonify, request
from sqlalchemy import func, or_, select

from app.extensions import db
from app.models import Order, User
from app.services import order_service
from app.utils import validators as v
from app.utils.auth import current_user
from app.utils.errors import bad_request, not_found
from . import admin_bp


@admin_bp.get("/orders")
def list_orders():
    page, per_page = v.query_int(request.args, "page", 1), v.query_int(request.args, "perPage", 20, maximum=100)
    query = select(Order).join(User, User.id == Order.user_id)
    status = request.args.get("status")
    if status:
        if status not in order_service.ORDER_STATUSES:
            raise bad_request("Unknown order status.", {"status": "invalid"})
        query = query.where(Order.status == status)
    q = (request.args.get("q") or "").strip()
    if q:
        query = query.where(or_(Order.order_number.ilike(f"%{q}%"), User.email.ilike(f"%{q}%"), Order.shipping_name.ilike(f"%{q}%")))
    total = db.session.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.session.scalars(query.order_by(Order.id.desc()).offset((page - 1) * per_page).limit(per_page)).all()
    data = [{**o.to_dict(), "customer": {"id": o.user_id, "name": o.user.name, "email": o.user.email}} for o in rows]
    return jsonify({"data": data, "meta": {"page": page, "perPage": per_page, "total": total, "totalPages": max(1, ceil(total / per_page))}})


@admin_bp.get("/orders/<int:order_id>")
def order_detail(order_id):
    order = db.session.get(Order, order_id)
    if order is None:
        raise not_found("Order not found.")
    return jsonify({"data": {**order.to_dict(), "customer": {"id": order.user_id, "name": order.user.name, "email": order.user.email}}})


@admin_bp.patch("/orders/<int:order_id>/status")
def update_order_status(order_id):
    data = v.json_body(request)
    note = v.text(data, "note", required=False, max_len=255)
    order = order_service.update_status(order_id, data.get("status"), current_user(), note)
    return jsonify({"data": order.to_dict()})
