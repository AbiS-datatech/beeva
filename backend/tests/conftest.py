"""Backend tests run against a REAL MySQL database (never SQLite).

They DROP and recreate every table, so the database name must end with "_test".
Configure with environment variables (defaults shown):
    TEST_DB_HOST=127.0.0.1  TEST_DB_PORT=3306  TEST_DB_USER=beeva  TEST_DB_PASSWORD=<yours>  TEST_DB_NAME=beeva_test
"""
import os
from datetime import timedelta
from pathlib import Path

import pymysql
import pytest
from flask_jwt_extended import create_access_token

from app import create_app
from app.extensions import db
from app.models import Category, Product, ProductVariant, User

DB_DIR = Path(__file__).resolve().parents[2] / "database"
HOST = os.getenv("TEST_DB_HOST", "127.0.0.1")
PORT = int(os.getenv("TEST_DB_PORT", "3306"))
USER = os.getenv("TEST_DB_USER", "beeva")
PASSWORD = os.getenv("TEST_DB_PASSWORD", "")
NAME = os.getenv("TEST_DB_NAME", "beeva_test")


def _load_sql(*files):
    if not NAME.endswith("_test"):
        raise RuntimeError("Refusing to run tests: TEST_DB_NAME must end with '_test' because tests drop all tables.")
    conn = pymysql.connect(host=HOST, port=PORT, user=USER, password=PASSWORD, database=NAME, charset="utf8mb4",
                           client_flag=pymysql.constants.CLIENT.MULTI_STATEMENTS)
    try:
        with conn.cursor() as cursor:
            for name in files:
                cursor.execute((DB_DIR / name).read_text(encoding="utf-8"))
                while cursor.nextset():
                    pass
        conn.commit()
    finally:
        conn.close()


@pytest.fixture()
def app():
    _load_sql("schema.sql", "seed.sql")
    app = create_app({
        "TESTING": True, "SECRET_KEY": "test-secret-key-not-for-production-0000000000000",
        "JWT_SECRET_KEY": "test-jwt-secret-key-not-for-production-111111111111",
        "JWT_ACCESS_TOKEN_EXPIRES": timedelta(hours=1),
        "SQLALCHEMY_DATABASE_URI": f"mysql+pymysql://{USER}:{PASSWORD}@{HOST}:{PORT}/{NAME}?charset=utf8mb4",
        "SQLALCHEMY_ENGINE_OPTIONS": {"pool_pre_ping": True, "connect_args": {"init_command": "SET time_zone = '+00:00'"}},
        "CORS_ORIGINS": ["http://localhost:5173"], "FREE_DELIVERY_THRESHOLD": __import__("decimal").Decimal("1999"),
        "DELIVERY_CHARGE": __import__("decimal").Decimal("99"), "MAX_QUANTITY_PER_ITEM": 10, "LOW_STOCK_THRESHOLD": 5,
    })
    with app.app_context():
        yield app
        db.session.remove()


@pytest.fixture()
def client(app):
    return app.test_client()


def auth(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def make_user(client, app):
    def _make(email="shopper@example.com", name="Test Shopper", password="Passw0rd!x", role="customer"):
        if role == "admin":
            user = User(name=name, email=email, role="admin")
            user.set_password(password)
            db.session.add(user)
            db.session.commit()
            return {"token": create_access_token(identity=str(user.id)), "id": user.id, "email": email}
        res = client.post("/api/auth/register", json={"name": name, "email": email, "password": password})
        assert res.status_code == 201, res.get_json()
        body = res.get_json()["data"]
        return {"token": body["token"], "id": body["user"]["id"], "email": email}
    return _make


@pytest.fixture()
def customer(make_user):
    return make_user()


@pytest.fixture()
def admin(make_user):
    return make_user(email="admin@example.com", name="Store Admin", role="admin")


@pytest.fixture()
def make_product(app):
    """Creates an extra product with one variant directly in MySQL (for exact price/stock scenarios)."""
    def _make(price="1000.00", stock=5, name="Test Tee", size="M", colour="Black"):
        category = Category.query.filter_by(section="men", slug="t-shirts").first()
        product = Product(category_id=category.id, name=name, slug=name.lower().replace(" ", "-"), price=price, audience="men", is_active=True)
        product.variants.append(ProductVariant(size=size, colour_name=colour, colour_hex="#000000", colour_family="Black", stock_qty=stock))
        db.session.add(product)
        db.session.commit()
        return {"productId": product.id, "variantId": product.variants[0].id}
    return _make


SHIPPING = {"fullName": "Asha Raman", "phone": "9876543210", "email": "asha@example.com", "line1": "12 Residency Road", "city": "Coimbatore", "state": "Tamil Nadu", "postalCode": "641001"}


@pytest.fixture()
def place_order(client):
    def _place(token, items, payment="cod", **extra):
        return client.post("/api/orders", headers=auth(token), json={"items": items, "shipping": SHIPPING, "paymentMethod": payment, **extra})
    return _place


def variant_stock(variant_id):
    db.session.rollback()  # end any open read snapshot so we see rows committed by other connections
    db.session.expire_all()
    return db.session.get(ProductVariant, variant_id).stock_qty
