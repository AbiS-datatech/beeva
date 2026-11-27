from math import ceil

from flask import Blueprint, jsonify, request
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Order, OrderItem, Product, Review
from app.utils import validators as v
from app.utils.auth import auth_required, current_user, optional_user
from app.utils.errors import conflict, forbidden, not_found

reviews_bp = Blueprint("reviews", __name__, url_prefix="/api")


def has_delivered_purchase(user_id, product_id):
    """Only a delivered order that contains the product makes a customer eligible to review it."""
    return db.session.scalar(
        select(OrderItem.id).join(Order, Order.id == OrderItem.order_id)
        .where(Order.user_id == user_id, Order.status == "Delivered", OrderItem.product_id == product_id).limit(1)
    ) is not None


def rating_summary(product_id):
    rows = dict(db.session.execute(select(Review.rating, func.count(Review.id)).where(Review.product_id == product_id).group_by(Review.rating)).all())
    count = sum(rows.values())
    average = round(sum(rating * n for rating, n in rows.items()) / count, 1) if count else 0
    return {"average": average, "count": count, "breakdown": {str(star): rows.get(star, 0) for star in (5, 4, 3, 2, 1)}}


def _fields(data, partial=False):
    out = {}
    if not partial or "rating" in data:
        out["rating"] = v.integer(data, "rating", minimum=1, maximum=5)
    if not partial or "title" in data:
        out["title"] = v.text(data, "title", required=False, max_len=120)
    if not partial or "comment" in data:
        out["comment"] = v.text(data, "comment", required=False, max_len=2000)
    return out


@reviews_bp.get("/products/<int:product_id>/reviews")
def list_reviews(product_id):
    if db.session.get(Product, product_id) is None:
        raise not_found("Product not found.")
    viewer = optional_user()
    page = v.query_int(request.args, "page", 1)
    per_page = v.query_int(request.args, "perPage", 10, maximum=50)
    query = select(Review).where(Review.product_id == product_id)
    total = db.session.scalar(select(func.count()).select_from(query.subquery()))
    rows = db.session.scalars(query.order_by(Review.id.desc()).offset((page - 1) * per_page).limit(per_page)).all()
    own = Review.query.filter_by(product_id=product_id, user_id=viewer.id).first() if viewer else None
    return jsonify({
        "data": {
            "summary": rating_summary(product_id),
            "reviews": [row.to_dict(viewer.id if viewer else None) for row in rows],
            "viewer": {"signedIn": viewer is not None, "canReview": bool(viewer and own is None and has_delivered_purchase(viewer.id, product_id)),
                       "hasReviewed": own is not None, "reviewId": own.id if own else None},
        },
        "meta": {"page": page, "perPage": per_page, "total": total, "totalPages": max(1, ceil(total / per_page))},
    })


@reviews_bp.post("/products/<int:product_id>/reviews")
@auth_required
def create_review(product_id):
    user = current_user()
    if db.session.get(Product, product_id) is None:
        raise not_found("Product not found.")
    fields = _fields(v.json_body(request))
    if not has_delivered_purchase(user.id, product_id):
        raise forbidden("You can review a product once an order containing it has been delivered.")
    if Review.query.filter_by(product_id=product_id, user_id=user.id).first():
        raise conflict("You have already reviewed this product. You can edit your review instead.", "already_reviewed")
    review = Review(product_id=product_id, user_id=user.id, **fields)
    db.session.add(review)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise conflict("You have already reviewed this product.", "already_reviewed") from None
    return jsonify({"data": review.to_dict(user.id)}), 201


@reviews_bp.put("/reviews/<int:review_id>")
@auth_required
def update_review(review_id):
    review = db.session.get(Review, review_id)
    if review is None:
        raise not_found("Review not found.")
    if review.user_id != current_user().id:
        raise forbidden("You can only edit your own review.")
    for key, value in _fields(v.json_body(request), partial=True).items():
        setattr(review, key, value)
    db.session.commit()
    return jsonify({"data": review.to_dict(current_user().id)})


@reviews_bp.delete("/reviews/<int:review_id>")
@auth_required
def delete_review(review_id):
    review = db.session.get(Review, review_id)
    if review is None:
        raise not_found("Review not found.")
    user = current_user()
    if review.user_id != user.id and user.role != "admin":
        raise forbidden("You can only delete your own review.")
    db.session.delete(review)
    db.session.commit()
    return jsonify({"data": {"deleted": True}})
