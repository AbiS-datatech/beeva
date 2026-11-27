from flask import Blueprint, jsonify, request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Product, WishlistItem
from app.models.user import iso
from app.utils import validators as v
from app.utils.auth import auth_required, current_user
from app.utils.errors import bad_request, not_found

wishlist_bp = Blueprint("wishlist", __name__, url_prefix="/api")


def _snapshot(user_id):
    rows = WishlistItem.query.filter_by(user_id=user_id).order_by(WishlistItem.id).all()
    return {"items": [{"productId": r.product_id, "addedAt": iso(r.created_at)} for r in rows], "count": len(rows)}


@wishlist_bp.get("/wishlist")
@auth_required
def get_wishlist():
    return jsonify({"data": _snapshot(current_user().id)})


@wishlist_bp.post("/wishlist")
@auth_required
def add_to_wishlist():
    data = v.json_body(request)
    product_id = v.integer(data, "productId", minimum=1)
    product = db.session.get(Product, product_id)
    if product is None or not product.is_active:
        raise not_found("Product not found.")
    user = current_user()
    created = False
    if not WishlistItem.query.filter_by(user_id=user.id, product_id=product_id).first():
        db.session.add(WishlistItem(user_id=user.id, product_id=product_id))
        try:
            db.session.commit()
            created = True
        except IntegrityError:  # a parallel request added it first: fine, it is saved
            db.session.rollback()
    return jsonify({"data": _snapshot(user.id)}), 201 if created else 200


@wishlist_bp.delete("/wishlist/<int:product_id>")
@auth_required
def remove_from_wishlist(product_id):
    item = WishlistItem.query.filter_by(user_id=current_user().id, product_id=product_id).first()
    if item is None:
        raise not_found("That product is not in your wishlist.")
    db.session.delete(item)
    db.session.commit()
    return jsonify({"data": _snapshot(current_user().id)})


@wishlist_bp.post("/wishlist/merge")
@auth_required
def merge_wishlist():
    """Merges a guest wishlist (product ids from Local Storage) into the account wishlist without losing anything."""
    data = v.json_body(request)
    ids = data.get("productIds")
    if not isinstance(ids, list) or len(ids) > 200 or any(isinstance(i, bool) or not isinstance(i, int) for i in ids):
        raise bad_request("productIds must be a list of product ids.", {"productIds": "invalid"})
    user = current_user()
    existing = {r.product_id for r in WishlistItem.query.filter_by(user_id=user.id).all()}
    valid = set(db.session.scalars(select(Product.id).where(Product.id.in_(set(ids)), Product.is_active.is_(True))).all())
    for product_id in ids:
        if product_id in valid and product_id not in existing:
            db.session.add(WishlistItem(user_id=user.id, product_id=product_id))
            existing.add(product_id)
    db.session.commit()
    return jsonify({"data": _snapshot(user.id)})
