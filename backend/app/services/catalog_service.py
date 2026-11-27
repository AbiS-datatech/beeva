import re
from math import ceil

from flask import current_app
from sqlalchemy import and_, exists, func, or_, select
from sqlalchemy.orm import selectinload

from app.extensions import db
from app.models import Category, Collection, Product, ProductVariant, Review, product_collections
from app.models.user import iso
from app.utils.errors import bad_request
from app.utils.validators import query_decimal, query_int

SORTS = {
    "featured": (Product.featured_rank.asc(), Product.id.asc()),
    "newest": (Product.created_at.desc(), Product.id.desc()),
    "price-asc": (Product.price.asc(), Product.id.asc()),
    "price-desc": (Product.price.desc(), Product.id.asc()),
    "popular": (Product.popularity.desc(), Product.id.asc()),
}
UNSPLASH = "images.unsplash.com"
SRC_WIDTHS = (320, 480, 720)


def image_payload(product):
    """Builds { src, srcSet, alt } for the first product image (null src when there is no photo)."""
    if not product.images:
        return {"src": None, "srcSet": None, "alt": product.name}
    image = product.images[0]
    if UNSPLASH in image.url and "?" not in image.url:
        build = lambda width: f"{image.url}?auto=format&fit=crop&w={width}&q=80"
        return {"src": build(SRC_WIDTHS[1]), "srcSet": ", ".join(f"{build(w)} {w}w" for w in SRC_WIDTHS), "alt": image.alt_text or product.name}
    return {"src": image.url, "srcSet": None, "alt": image.alt_text or product.name}


def rating_summaries(product_ids):
    if not product_ids:
        return {}
    rows = db.session.execute(
        select(Review.product_id, func.avg(Review.rating), func.count(Review.id)).where(Review.product_id.in_(product_ids)).group_by(Review.product_id)
    ).all()
    return {pid: {"average": round(float(avg), 1), "count": count} for pid, avg, count in rows}


def product_to_dict(product, ratings=None, admin=False):
    sizes = list(dict.fromkeys(v.size for v in product.variants))
    colours = {}
    for v in product.variants:
        colours.setdefault(v.colour_name, {"name": v.colour_name, "hex": v.colour_hex, "family": v.colour_family})
    data = {
        "id": product.id, "slug": product.slug, "name": product.name,
        "section": product.category.section, "category": product.category.slug, "categoryId": product.category_id,
        "categoryName": product.category.name, "audience": product.audience_list,
        "price": float(product.price), "originalPrice": float(product.original_price) if product.original_price else None,
        "description": product.description or "",
        "sizes": [] if sizes == ["One Size"] else sizes,
        "colors": list(colours.values()),
        "variants": [{"id": v.id, "size": v.size, "colour": v.colour_name, "stock": v.stock_qty} for v in product.variants],
        "stock": sum(v.stock_qty for v in product.variants),
        "isNew": product.is_new, "isBestSeller": product.is_best_seller,
        "createdAt": iso(product.created_at), "popularity": product.popularity, "featuredRank": product.featured_rank,
        "collections": [c.slug for c in product.collections],
        "keywords": [k for k in (product.keywords or "").split(",") if k],
        "image": image_payload(product),
        "rating": (ratings or {}).get(product.id, {"average": 0, "count": 0}),
    }
    if admin:
        data.update({"isActive": product.is_active, "images": [{"id": i.id, "url": i.url, "alt": i.alt_text} for i in product.images],
                     "variantDetails": [{"id": v.id, "size": v.size, "colourName": v.colour_name, "colourHex": v.colour_hex,
                                         "colourFamily": v.colour_family, "stockQty": v.stock_qty} for v in product.variants]})
    return data


def _multi(args, key):
    values = []
    for raw in args.getlist(key):
        values.extend(part.strip() for part in raw.split(",") if part.strip())
    return values


def _token_variants(token):
    variants = {token}
    if token.endswith("es"):
        variants.add(token[:-2])
    if token.endswith("s"):
        variants.add(token[:-1])
    return [v for v in variants if len(v) >= 2]


def _search_clause(token):
    clauses = []
    for variant in _token_variants(token):
        like = f"%{variant}%"
        clauses += [Product.name.ilike(like), Product.keywords.ilike(like), Product.description.ilike(like),
                    Category.name.ilike(like), Category.slug.ilike(like),
                    exists().where(and_(ProductVariant.product_id == Product.id, ProductVariant.colour_name.ilike(like))),
                    exists().where(and_(product_collections.c.product_id == Product.id, product_collections.c.collection_id == Collection.id, Collection.slug.ilike(like)))]
    return or_(*clauses)


def _audience_has(section):
    return func.find_in_set(section, Product.audience) > 0


def _scope_clause(section, categories):
    """Same scoping rules the storefront uses for /shop/:section/:category."""
    if section == "accessories":
        base = Category.section == "accessories"
        return and_(base, Category.slug.in_(categories)) if categories else base
    if section in ("men", "women"):
        own, own_acc = Category.section == section, and_(Category.section == "accessories", _audience_has(section))
        if not categories:
            return or_(own, own_acc)
        parts = []
        for slug in categories:
            if slug == "clothing":
                parts.append(own)
            elif slug == "accessories":
                parts.append(own_acc)
            else:
                parts.append(and_(own, Category.slug == slug))
        return or_(*parts)
    return Category.slug.in_(categories) if categories else None


def build_product_query(args, *, include_inactive=False):
    query = select(Product).join(Category, Category.id == Product.category_id)
    if not include_inactive:
        query = query.where(Product.is_active.is_(True))

    section = args.get("section")
    if section and section not in ("men", "women", "accessories"):
        raise bad_request("section must be men, women or accessories.", {"section": "invalid"})
    scope = _scope_clause(section, _multi(args, "category"))
    if scope is not None:
        query = query.where(scope)

    collection = args.get("collection")
    if collection == "new-arrivals":
        query = query.where(Product.is_new.is_(True))
    elif collection == "best-sellers":
        query = query.where(Product.is_best_seller.is_(True))
    elif collection:
        query = query.where(exists().where(and_(product_collections.c.product_id == Product.id, product_collections.c.collection_id == Collection.id, Collection.slug == collection)))

    for token in re.split(r"\s+", (args.get("q") or "").strip().lower()):
        if token:
            query = query.where(_search_clause(token))

    minimum, maximum = query_decimal(args, "minPrice"), query_decimal(args, "maxPrice")
    if minimum is not None:
        query = query.where(Product.price >= minimum)
    if maximum is not None:
        query = query.where(Product.price <= maximum)

    sizes = _multi(args, "size")
    if sizes:
        query = query.where(exists().where(and_(ProductVariant.product_id == Product.id, ProductVariant.size.in_(sizes))))
    colours = _multi(args, "colour")
    if colours:
        query = query.where(exists().where(and_(ProductVariant.product_id == Product.id, ProductVariant.colour_family.in_(colours))))

    availability = set(_multi(args, "availability"))
    if availability - {"in-stock", "out-of-stock"}:
        raise bad_request("availability must be in-stock or out-of-stock.", {"availability": "invalid"})
    in_stock = exists().where(and_(ProductVariant.product_id == Product.id, ProductVariant.stock_qty > 0))
    if availability == {"in-stock"}:
        query = query.where(in_stock)
    elif availability == {"out-of-stock"}:
        query = query.where(~in_stock)

    sort = args.get("sort") or "featured"
    if sort not in SORTS:
        raise bad_request(f"sort must be one of: {', '.join(SORTS)}.", {"sort": "invalid"})
    return query, SORTS[sort]


def paginate_products(args, *, include_inactive=False, admin=False, default_per_page=12):
    query, order = build_product_query(args, include_inactive=include_inactive)
    page = query_int(args, "page", 1)
    per_page = query_int(args, "perPage", default_per_page, maximum=100)
    total = db.session.scalar(select(func.count()).select_from(query.order_by(None).subquery()))
    rows = db.session.scalars(
        query.order_by(*order).offset((page - 1) * per_page).limit(per_page)
        .options(selectinload(Product.images), selectinload(Product.variants), selectinload(Product.collections), selectinload(Product.category))
    ).all()
    ratings = rating_summaries([p.id for p in rows])
    return [product_to_dict(p, ratings, admin=admin) for p in rows], {"page": page, "perPage": per_page, "total": total, "totalPages": max(1, ceil(total / per_page))}


def get_product(slug=None, product_id=None, include_inactive=False):
    query = select(Product).options(selectinload(Product.images), selectinload(Product.variants), selectinload(Product.collections), selectinload(Product.category))
    query = query.where(Product.slug == slug) if slug is not None else query.where(Product.id == product_id)
    if not include_inactive:
        query = query.where(Product.is_active.is_(True))
    return db.session.scalars(query).first()


def low_stock_threshold():
    return current_app.config["LOW_STOCK_THRESHOLD"]
