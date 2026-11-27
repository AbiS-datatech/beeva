from app.extensions import db

product_collections = db.Table(
    "product_collections",
    db.Column("product_id", db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), primary_key=True),
    db.Column("collection_id", db.Integer, db.ForeignKey("collections.id", ondelete="CASCADE"), primary_key=True),
)


class Category(db.Model):
    __tablename__ = "categories"

    id = db.Column(db.Integer, primary_key=True)
    parent_id = db.Column(db.Integer, db.ForeignKey("categories.id", ondelete="SET NULL"))
    section = db.Column(db.String(20), nullable=False)
    name = db.Column(db.String(80), nullable=False)
    slug = db.Column(db.String(80), nullable=False)
    description = db.Column(db.String(255))
    sort_order = db.Column(db.Integer, nullable=False, default=0)

    def to_dict(self, product_count=None):
        data = {"id": self.id, "section": self.section, "name": self.name, "slug": self.slug, "description": self.description, "sortOrder": self.sort_order}
        if product_count is not None:
            data["productCount"] = product_count
        return data


class Collection(db.Model):
    __tablename__ = "collections"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), nullable=False)
    slug = db.Column(db.String(80), nullable=False, unique=True)
    description = db.Column(db.String(255))

    def to_dict(self):
        return {"id": self.id, "name": self.name, "slug": self.slug, "description": self.description}


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    category_id = db.Column(db.Integer, db.ForeignKey("categories.id"), nullable=False)
    name = db.Column(db.String(160), nullable=False)
    slug = db.Column(db.String(180), nullable=False, unique=True)
    description = db.Column(db.Text)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    original_price = db.Column(db.Numeric(10, 2))
    audience = db.Column(db.String(20), nullable=False, default="")  # MySQL SET('men','women'), e.g. "men,women"
    keywords = db.Column(db.String(500))
    is_new = db.Column(db.Boolean, nullable=False, default=False)
    is_best_seller = db.Column(db.Boolean, nullable=False, default=False)
    popularity = db.Column(db.Integer, nullable=False, default=0)
    featured_rank = db.Column(db.Integer, nullable=False, default=0)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, server_default=db.text("CURRENT_TIMESTAMP"))

    category = db.relationship("Category")
    images = db.relationship("ProductImage", order_by="ProductImage.sort_order", cascade="all, delete-orphan", passive_deletes=True)
    variants = db.relationship("ProductVariant", order_by="ProductVariant.id", cascade="all, delete-orphan", passive_deletes=True)
    collections = db.relationship("Collection", secondary=product_collections)

    @property
    def audience_list(self):
        return [part for part in (self.audience or "").split(",") if part]


class ProductImage(db.Model):
    __tablename__ = "product_images"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    url = db.Column(db.String(500), nullable=False)
    alt_text = db.Column(db.String(255))
    sort_order = db.Column(db.Integer, nullable=False, default=0)


class ProductVariant(db.Model):
    __tablename__ = "product_variants"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    size = db.Column(db.String(20), nullable=False, default="One Size")
    colour_name = db.Column(db.String(50), nullable=False)
    colour_hex = db.Column(db.String(7), nullable=False, default="#cccccc")
    colour_family = db.Column(db.String(30), nullable=False, default="Multi")
    stock_qty = db.Column(db.Integer, nullable=False, default=0)

    product = db.relationship("Product", back_populates=None, viewonly=True)
