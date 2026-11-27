import re

from flask import jsonify, request
from sqlalchemy import func, select

from app.extensions import db
from app.models import Category, Product
from app.utils import validators as v
from app.utils.errors import bad_request, conflict, not_found
from . import admin_bp

SECTIONS = ("men", "women", "accessories")


def _slug(value):
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def _fields(data, partial=False):
    out = {}
    if not partial or "name" in data:
        out["name"] = v.text(data, "name", max_len=80, min_len=2)
    if not partial or "section" in data:
        out["section"] = data.get("section")
        if out["section"] not in SECTIONS:
            raise bad_request("section must be men, women or accessories.", {"section": "invalid"})
    if "slug" in data and data["slug"]:
        out["slug"] = _slug(v.text(data, "slug", max_len=80))
    if "description" in data:
        out["description"] = v.text(data, "description", required=False, max_len=255)
    if "sortOrder" in data:
        out["sort_order"] = v.integer(data, "sortOrder", minimum=0, maximum=9999)
    return out


def _unique(section, slug, exclude_id=None):
    existing = Category.query.filter_by(section=section, slug=slug).first()
    if existing and existing.id != exclude_id:
        raise conflict("A category with that name already exists in this section.", "category_exists")


@admin_bp.get("/categories")
def list_categories():
    counts = dict(db.session.execute(select(Product.category_id, func.count(Product.id)).group_by(Product.category_id)).all())
    rows = Category.query.order_by(Category.section, Category.sort_order, Category.id).all()
    return jsonify({"data": [row.to_dict(counts.get(row.id, 0)) for row in rows]})


@admin_bp.post("/categories")
def create_category():
    fields = _fields(v.json_body(request))
    fields.setdefault("slug", _slug(fields["name"]))
    _unique(fields["section"], fields["slug"])
    category = Category(**fields)
    db.session.add(category)
    db.session.commit()
    return jsonify({"data": category.to_dict(0)}), 201


@admin_bp.put("/categories/<int:category_id>")
def update_category(category_id):
    category = db.session.get(Category, category_id)
    if category is None:
        raise not_found("Category not found.")
    fields = _fields(v.json_body(request), partial=True)
    _unique(fields.get("section", category.section), fields.get("slug", category.slug), category.id)
    for key, value in fields.items():
        setattr(category, key, value)
    db.session.commit()
    return jsonify({"data": category.to_dict()})


@admin_bp.delete("/categories/<int:category_id>")
def delete_category(category_id):
    category = db.session.get(Category, category_id)
    if category is None:
        raise not_found("Category not found.")
    if db.session.scalar(select(func.count(Product.id)).where(Product.category_id == category_id)):
        raise conflict("This category still has products. Move or delete them first.", "category_in_use")
    db.session.delete(category)
    db.session.commit()
    return jsonify({"data": {"deleted": True}})
