from math import ceil

from flask import jsonify, request
from sqlalchemy import func, select

from app.extensions import db
from app.models import Product, Review, User
from app.models.user import iso
from app.utils import validators as v
from app.utils.errors import not_found
from . import admin_bp


@admin_bp.get("/reviews")
def list_reviews():
    page, per_page = v.query_int(request.args, "page", 1), v.query_int(request.args, "perPage", 20, maximum=100)
    query = select(Review, Product.name, User.email).join(Product, Product.id == Review.product_id).join(User, User.id == Review.user_id)
    product_id = request.args.get("productId")
    if product_id and product_id.isdigit():
        query = query.where(Review.product_id == int(product_id))
    total = db.session.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.session.execute(query.order_by(Review.id.desc()).offset((page - 1) * per_page).limit(per_page)).all()
    data = [{"id": r.id, "productId": r.product_id, "productName": name, "customerEmail": email, "rating": r.rating, "title": r.title,
             "comment": r.comment, "createdAt": iso(r.created_at)} for r, name, email in rows]
    return jsonify({"data": data, "meta": {"page": page, "perPage": per_page, "total": total, "totalPages": max(1, ceil(total / per_page))}})


@admin_bp.delete("/reviews/<int:review_id>")
def delete_review(review_id):
    review = db.session.get(Review, review_id)
    if review is None:
        raise not_found("Review not found.")
    db.session.delete(review)
    db.session.commit()
    return jsonify({"data": {"deleted": True}})
