from math import ceil

from flask import Blueprint, jsonify, request
from sqlalchemy import func, select

from app.extensions import db
from app.models import Order
from app.services import order_service
from app.utils import validators as v
from app.utils.auth import auth_required, current_user
from app.utils.errors import bad_request, not_found

orders_bp = Blueprint("orders", __name__, url_prefix="/api")


@orders_bp.post("/orders")
@auth_required
def create_order():
    order = order_service.place_order(current_user(), v.json_body(request))
    return jsonify({"data": order.to_dict()}), 201


@orders_bp.get("/orders")
@auth_required
def list_orders():
    page = v.query_int(request.args, "page", 1)
    per_page = v.query_int(request.args, "perPage", 10, maximum=50)
    query = select(Order).where(Order.user_id == current_user().id)
    status = request.args.get("status")
    if status:
        if status not in order_service.ORDER_STATUSES:
            raise bad_request("Unknown order status.", {"status": "invalid"})
        query = query.where(Order.status == status)
    total = db.session.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.session.scalars(query.order_by(Order.id.desc()).offset((page - 1) * per_page).limit(per_page)).all()
    return jsonify({"data": [row.to_dict() for row in rows], "meta": {"page": page, "perPage": per_page, "total": total, "totalPages": max(1, ceil(total / per_page))}})


@orders_bp.get("/orders/<int:order_id>")
@auth_required
def order_detail(order_id):
    order = Order.query.filter_by(id=order_id, user_id=current_user().id).first()
    if order is None:
        raise not_found("Order not found.")
    return jsonify({"data": order.to_dict()})


@orders_bp.patch("/orders/<int:order_id>/cancel")
@auth_required
def cancel(order_id):
    data = request.get_json(silent=True) or {}
    reason = v.text(data, "reason", required=False, max_len=255) if isinstance(data, dict) else None
    order = order_service.cancel_order(order_id, current_user(), as_owner=True, reason=reason)
    return jsonify({"data": order.to_dict()})
