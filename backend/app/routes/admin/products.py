import re

from flask import jsonify, request
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Category, Collection, Product, ProductImage, ProductVariant
from app.services import catalog_service as catalog
from app.utils import validators as v
from app.utils.errors import bad_request, conflict, not_found
from . import admin_bp

HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
FAMILIES = ("Black", "White", "Grey", "Brown", "Beige", "Red", "Blue", "Green", "Yellow", "Gold", "Silver", "Pink", "Multi")


def _slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "product"


def _unique_slug(name, exclude_id=None):
    base, slug, n = _slugify(name), _slugify(name), 1
    while (existing := Product.query.filter_by(slug=slug).first()) and existing.id != exclude_id:
        n += 1
        slug = f"{base}-{n}"
    return slug


def _flag(data, key, default):
    value = data.get(key, default)
    if not isinstance(value, bool):
        raise bad_request(f"{key} must be true or false.", {key: "invalid"})
    return value


def _variant_fields(data):
    colour = v.text(data, "colourName", max_len=50, field="Colour name")
    hex_value = data.get("colourHex") or "#cccccc"
    if not isinstance(hex_value, str) or not HEX_RE.match(hex_value):
        raise bad_request("colourHex must look like #aabbcc.", {"colourHex": "invalid"})
    family = data.get("colourFamily") or "Multi"
    if family not in FAMILIES:
        raise bad_request(f"colourFamily must be one of: {', '.join(FAMILIES)}.", {"colourFamily": "invalid"})
    return {"size": v.text(data, "size", required=False, max_len=20) or "One Size", "colour_name": colour, "colour_hex": hex_value.lower(),
            "colour_family": family, "stock_qty": v.integer(data, "stockQty", minimum=0, maximum=100000)}


def _apply_product(product, data, *, partial):
    if not partial or "name" in data:
        product.name = v.text(data, "name", max_len=160, min_len=2, field="Name")
    if not partial or "categoryId" in data:
        category = db.session.get(Category, v.integer(data, "categoryId", minimum=1))
        if category is None:
            raise bad_request("That category does not exist.", {"categoryId": "invalid"})
        product.category_id = category.id
    if not partial or "price" in data:
        product.price = v.money(data, "price")
    if "originalPrice" in data:
        product.original_price = v.money(data, "originalPrice", required=False)
    if product.original_price is not None and product.original_price <= product.price:
        raise bad_request("Original price must be higher than the selling price.", {"originalPrice": "range"})
    if "description" in data or not partial:
        product.description = v.text(data, "description", required=False, max_len=4000)
    if "audience" in data or not partial:
        audience = data.get("audience") or []
        if not isinstance(audience, list) or not audience or any(a not in ("men", "women") for a in audience):
            raise bad_request("audience must list men and/or women.", {"audience": "invalid"})
        product.audience = ",".join(a for a in ("men", "women") if a in audience)
    if "keywords" in data:
        keywords = data.get("keywords") or []
        product.keywords = ",".join(str(k).strip().lower() for k in keywords if str(k).strip())[:500] if isinstance(keywords, list) else None
    for key, attr in (("isNew", "is_new"), ("isBestSeller", "is_best_seller"), ("isActive", "is_active")):
        if key in data or not partial:
            setattr(product, attr, _flag(data, key, attr == "is_active"))
    if "popularity" in data:
        product.popularity = v.integer(data, "popularity", minimum=0, maximum=100000)
    if "collections" in data:
        slugs = data.get("collections") or []
        found = Collection.query.filter(Collection.slug.in_(slugs)).all() if isinstance(slugs, list) else []
        if not isinstance(slugs, list) or len(found) != len(set(slugs)):
            raise bad_request("collections must be valid collection slugs.", {"collections": "invalid"})
        product.collections = found
    if "imageUrl" in data:
        url = v.text(data, "imageUrl", required=False, max_len=500)
        if url and not re.match(r"^https?://", url):
            raise bad_request("imageUrl must start with http:// or https://.", {"imageUrl": "invalid"})
        product.images = [ProductImage(url=url, alt_text=v.text(data, "imageAlt", required=False, max_len=255) or product.name, sort_order=0)] if url else []


@admin_bp.get("/products")
def list_products():
    data, meta = catalog.paginate_products(request.args, include_inactive=True, admin=True, default_per_page=20)
    return jsonify({"data": data, "meta": meta})


@admin_bp.get("/products/<int:product_id>")
def product_detail(product_id):
    product = catalog.get_product(product_id=product_id, include_inactive=True)
    if product is None:
        raise not_found("Product not found.")
    return jsonify({"data": catalog.product_to_dict(product, catalog.rating_summaries([product.id]), admin=True)})


@admin_bp.post("/products")
def create_product():
    data = v.json_body(request)
    variants = data.get("variants")
    if not isinstance(variants, list) or not variants:
        raise bad_request("A product needs at least one size/colour variant with stock.", {"variants": "required"})
    product = Product(featured_rank=0)
    try:
        _apply_product(product, data, partial=False)
        product.slug = _unique_slug(product.name)
        seen = set()
        for item in variants:
            if not isinstance(item, dict):
                raise bad_request("Each variant must be an object.", {"variants": "invalid"})
            fields = _variant_fields(item)
            key = (fields["size"], fields["colour_name"])
            if key in seen:
                raise bad_request("Duplicate size/colour variant.", {"variants": "duplicate"})
            seen.add(key)
            product.variants.append(ProductVariant(**fields))
        db.session.add(product)
        db.session.flush()
        product.featured_rank = product.id
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return jsonify({"data": catalog.product_to_dict(catalog.get_product(product_id=product.id, include_inactive=True), admin=True)}), 201


@admin_bp.put("/products/<int:product_id>")
def update_product(product_id):
    product = db.session.get(Product, product_id)
    if product is None:
        raise not_found("Product not found.")
    try:
        data = v.json_body(request)
        name_before = product.name
        _apply_product(product, data, partial=True)
        if product.name != name_before:
            product.slug = _unique_slug(product.name, product.id)
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise
    return jsonify({"data": catalog.product_to_dict(catalog.get_product(product_id=product_id, include_inactive=True), admin=True)})


@admin_bp.delete("/products/<int:product_id>")
def delete_product(product_id):
    product = db.session.get(Product, product_id)
    if product is None:
        raise not_found("Product not found.")
    db.session.delete(product)  # variants/images/wishlist/reviews cascade; past order_items keep their snapshot (product_id -> NULL)
    db.session.commit()
    return jsonify({"data": {"deleted": True}})


@admin_bp.post("/products/<int:product_id>/variants")
def add_variant(product_id):
    if db.session.get(Product, product_id) is None:
        raise not_found("Product not found.")
    variant = ProductVariant(product_id=product_id, **_variant_fields(v.json_body(request)))
    db.session.add(variant)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise conflict("That size and colour already exists for this product.", "variant_exists") from None
    return jsonify({"data": catalog.product_to_dict(catalog.get_product(product_id=product_id, include_inactive=True), admin=True)}), 201


@admin_bp.put("/variants/<int:variant_id>")
def update_variant(variant_id):
    variant = db.session.get(ProductVariant, variant_id)
    if variant is None:
        raise not_found("Variant not found.")
    for key, value in _variant_fields({**{"colourName": variant.colour_name, "colourHex": variant.colour_hex, "colourFamily": variant.colour_family,
                                          "size": variant.size, "stockQty": variant.stock_qty}, **v.json_body(request)}).items():
        setattr(variant, key, value)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise conflict("That size and colour already exists for this product.", "variant_exists") from None
    return jsonify({"data": catalog.product_to_dict(catalog.get_product(product_id=variant.product_id, include_inactive=True), admin=True)})


@admin_bp.patch("/variants/<int:variant_id>/stock")
def set_stock(variant_id):
    variant = db.session.get(ProductVariant, variant_id)
    if variant is None:
        raise not_found("Variant not found.")
    variant.stock_qty = v.integer(v.json_body(request), "stockQty", minimum=0, maximum=100000)
    db.session.commit()
    return jsonify({"data": {"variantId": variant.id, "stockQty": variant.stock_qty}})


@admin_bp.delete("/variants/<int:variant_id>")
def delete_variant(variant_id):
    variant = db.session.get(ProductVariant, variant_id)
    if variant is None:
        raise not_found("Variant not found.")
    product_id = variant.product_id
    db.session.delete(variant)
    db.session.commit()
    return jsonify({"data": catalog.product_to_dict(catalog.get_product(product_id=product_id, include_inactive=True), admin=True)})
