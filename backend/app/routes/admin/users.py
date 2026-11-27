from math import ceil

from flask import jsonify, request
from sqlalchemy import func, or_, select

from app.extensions import db
from app.models import Order, User
from app.models.user import iso
from app.utils import validators as v
from . import admin_bp


@admin_bp.get("/customers")
def list_customers():
    page, per_page = v.query_int(request.args, "page", 1), v.query_int(request.args, "perPage", 20, maximum=100)
    query = select(User).where(User.role == "customer")
    q = (request.args.get("q") or "").strip()
    if q:
        query = query.where(or_(User.name.ilike(f"%{q}%"), User.email.ilike(f"%{q}%")))
    total = db.session.scalar(select(func.count()).select_from(query.subquery()))
    users = db.session.scalars(query.order_by(User.id.desc()).offset((page - 1) * per_page).limit(per_page)).all()
    stats = {uid: (n, spent) for uid, n, spent in db.session.execute(
        select(Order.user_id, func.count(Order.id), func.coalesce(func.sum(Order.total), 0)).where(Order.user_id.in_([u.id for u in users]), Order.status != "Cancelled").group_by(Order.user_id)).all()}
    data = [{"id": u.id, "name": u.name, "email": u.email, "phone": u.phone, "createdAt": iso(u.created_at),
             "orderCount": stats.get(u.id, (0, 0))[0], "totalSpent": float(stats.get(u.id, (0, 0))[1])} for u in users]
    return jsonify({"data": data, "meta": {"page": page, "perPage": per_page, "total": total, "totalPages": max(1, ceil(total / per_page))}})
