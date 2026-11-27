from flask import Blueprint, jsonify, request
from sqlalchemy import func, select

from app.extensions import db
from app.models import Category, Collection, Product
from app.services import catalog_service as catalog
from app.utils.errors import not_found

catalog_bp = Blueprint("catalog", __name__, url_prefix="/api")


@catalog_bp.get("/products")
def list_products():
    data, meta = catalog.paginate_products(request.args)
    return jsonify({"data": data, "meta": meta})


@catalog_bp.get("/products/<slug>")
def product_detail(slug):
    product = catalog.get_product(slug=slug)
    if product is None:
        raise not_found("Product not found.")
    return jsonify({"data": catalog.product_to_dict(product, catalog.rating_summaries([product.id]))})


@catalog_bp.get("/categories")
def list_categories():
    counts = dict(db.session.execute(select(Product.category_id, func.count(Product.id)).where(Product.is_active.is_(True)).group_by(Product.category_id)).all())
    rows = Category.query.order_by(Category.section, Category.sort_order, Category.id).all()
    return jsonify({"data": [row.to_dict(counts.get(row.id, 0)) for row in rows]})


@catalog_bp.get("/collections")
def list_collections():
    return jsonify({"data": [row.to_dict() for row in Collection.query.order_by(Collection.id).all()]})
