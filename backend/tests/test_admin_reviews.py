from datetime import timedelta

from flask_jwt_extended import create_access_token

from app.models import ProductVariant
from tests.conftest import auth, variant_stock

ADMIN_ROUTES = [
    ("get", "/api/admin/stats"), ("get", "/api/admin/products"), ("get", "/api/admin/products/1"), ("post", "/api/admin/products"),
    ("put", "/api/admin/products/1"), ("delete", "/api/admin/products/1"), ("post", "/api/admin/products/1/variants"),
    ("put", "/api/admin/variants/1"), ("patch", "/api/admin/variants/1/stock"), ("delete", "/api/admin/variants/1"),
    ("get", "/api/admin/categories"), ("post", "/api/admin/categories"), ("put", "/api/admin/categories/1"), ("delete", "/api/admin/categories/1"),
    ("get", "/api/admin/orders"), ("get", "/api/admin/orders/1"), ("patch", "/api/admin/orders/1/status"),
    ("get", "/api/admin/customers"), ("get", "/api/admin/reviews"), ("delete", "/api/admin/reviews/1"),
]


def test_16_customer_gets_403_on_every_admin_route(client, customer):
    for method, url in ADMIN_ROUTES:
        res = getattr(client, method)(url, headers=auth(customer["token"]), json={})
        assert res.status_code == 403, (method, url, res.status_code)


def test_17_unauthenticated_gets_401_on_every_admin_route(client):
    for method, url in ADMIN_ROUTES:
        res = getattr(client, method)(url, json={})
        assert res.status_code == 401, (method, url, res.status_code)


def test_forged_admin_claim_is_still_403_because_role_is_read_from_database(client, customer):
    forged = create_access_token(identity=str(customer["id"]), additional_claims={"role": "admin"})
    assert client.get("/api/admin/stats", headers=auth(forged)).status_code == 403


def test_admin_routes_all_live_under_the_guarded_blueprint(app):
    admin_rules = [r.rule for r in app.url_map.iter_rules() if "admin" in r.rule]
    assert admin_rules and all(r.startswith("/api/admin/") for r in admin_rules)
    assert {(m.lower(), u.split("/api/admin")[1].split("/")[1]) for m, u in ADMIN_ROUTES} <= {(m.lower(), r.split("/")[3]) for r in admin_rules for m in ("get", "post", "put", "patch", "delete")}


def test_deactivated_user_token_stops_working(client, customer, app):
    from app.extensions import db
    from app.models import User
    db.session.get(User, customer["id"]).is_active = False
    db.session.commit()
    assert client.get("/api/auth/me", headers=auth(customer["token"])).status_code == 401


def test_admin_dashboard_stats(client, admin, customer, make_product, place_order):
    p = make_product(price="2500.00", stock=10)
    place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 2}])
    stats = client.get("/api/admin/stats", headers=auth(admin["token"])).get_json()["data"]
    assert stats["totals"]["products"] == 46 and stats["totals"]["customers"] == 1 and stats["totals"]["orders"] == 1 and stats["totals"]["revenue"] == 5000.0
    assert stats["ordersByStatus"]["Pending"] == 1 and stats["recentOrders"][0]["customer"] == "Asha Raman"
    assert all(v["stockQty"] <= stats["lowStockThreshold"] for v in stats["lowStock"])


def test_admin_product_crud_variants_and_stock(client, admin):
    h = auth(admin["token"])
    cat = client.get("/api/admin/categories", headers=h).get_json()["data"][0]
    payload = {"name": "Linen Kurta", "categoryId": cat["id"], "price": 2499, "originalPrice": 2999, "audience": ["men"], "description": "Soft linen.",
               "collections": ["wedding"], "imageUrl": "https://images.unsplash.com/photo-1", "variants": [{"size": "M", "colourName": "Ivory", "colourHex": "#efe6d4", "colourFamily": "White", "stockQty": 7}]}
    created = client.post("/api/admin/products", headers=h, json=payload)
    product = created.get_json()["data"]
    assert created.status_code == 201 and product["slug"] == "linen-kurta" and product["stock"] == 7 and product["collections"] == ["wedding"]
    assert client.post("/api/admin/products", headers=h, json={**payload, "variants": []}).status_code == 400
    assert client.post("/api/admin/products", headers=h, json={**payload, "price": -5}).status_code == 400
    assert client.post("/api/admin/products", headers=h, json={**payload, "originalPrice": 100}).status_code == 400
    assert client.post("/api/admin/products", headers=h, json={**payload, "categoryId": 9999}).status_code == 400
    again = client.post("/api/admin/products", headers=h, json=payload).get_json()["data"]
    assert again["slug"] == "linen-kurta-2"
    updated = client.put(f"/api/admin/products/{product['id']}", headers=h, json={"price": 2199, "isActive": False}).get_json()["data"]
    assert updated["price"] == 2199 and updated["isActive"] is False
    assert client.get(f"/api/products/{product['slug']}").status_code == 404  # inactive products are hidden from the storefront
    v = product["variants"][0]
    assert client.patch(f"/api/admin/variants/{v['id']}/stock", headers=h, json={"stockQty": 3}).get_json()["data"]["stockQty"] == 3
    assert client.patch(f"/api/admin/variants/{v['id']}/stock", headers=h, json={"stockQty": -1}).status_code == 400
    added = client.post(f"/api/admin/products/{product['id']}/variants", headers=h, json={"size": "L", "colourName": "Ivory", "stockQty": 2})
    assert added.status_code == 201 and len(added.get_json()["data"]["variants"]) == 2
    assert client.post(f"/api/admin/products/{product['id']}/variants", headers=h, json={"size": "L", "colourName": "Ivory", "stockQty": 1}).status_code == 409
    assert client.delete(f"/api/admin/products/{product['id']}", headers=h).status_code == 200
    assert client.get(f"/api/admin/products/{product['id']}", headers=h).status_code == 404


def test_admin_categories_conflicts(client, admin):
    h = auth(admin["token"])
    cats = client.get("/api/admin/categories", headers=h).get_json()["data"]
    in_use = next(c for c in cats if c["productCount"] > 0)
    assert client.delete(f"/api/admin/categories/{in_use['id']}", headers=h).status_code == 409
    assert client.post("/api/admin/categories", headers=h, json={"name": in_use["name"], "section": in_use["section"]}).status_code == 409
    new = client.post("/api/admin/categories", headers=h, json={"name": "Scarves", "section": "accessories"})
    assert new.status_code == 201 and client.delete(f"/api/admin/categories/{new.get_json()['data']['id']}", headers=h).status_code == 200
    assert client.post("/api/admin/categories", headers=h, json={"name": "X", "section": "kids"}).status_code == 400


def test_admin_order_transitions_and_admin_cancel_restores_stock(client, admin, customer, make_product, place_order):
    p = make_product(stock=5)
    order = place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 3}], payment="cod").get_json()["data"]
    h = auth(admin["token"])
    url = f"/api/admin/orders/{order['id']}/status"
    assert client.patch(url, headers=h, json={"status": "Delivered"}).status_code == 409  # cannot skip steps
    assert client.patch(url, headers=h, json={"status": "Nonsense"}).status_code == 400
    assert client.patch(url, headers=h, json={"status": "Confirmed"}).get_json()["data"]["status"] == "Confirmed"
    cancelled = client.patch(url, headers=h, json={"status": "Cancelled", "note": "Out of courier area"}).get_json()["data"]
    assert cancelled["status"] == "Cancelled" and variant_stock(p["variantId"]) == 5
    assert client.patch(url, headers=h, json={"status": "Cancelled"}).status_code == 409 and variant_stock(p["variantId"]) == 5
    listing = client.get("/api/admin/orders?status=Cancelled&q=" + order["orderNumber"][:8], headers=h).get_json()
    assert listing["meta"]["total"] == 1 and listing["data"][0]["customer"]["email"] == customer["email"]


def deliver(client, admin, order_id):
    h = auth(admin["token"])
    for status in ("Confirmed", "Shipped", "Delivered"):
        assert client.patch(f"/api/admin/orders/{order_id}/status", headers=h, json={"status": status}).status_code == 200


def test_cod_marked_paid_on_delivery(client, admin, customer, make_product, place_order):
    p = make_product(stock=5)
    order = place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 1}]).get_json()["data"]
    assert order["paymentStatus"] == "pending"
    deliver(client, admin, order["id"])
    assert client.get(f"/api/orders/{order['id']}", headers=auth(customer["token"])).get_json()["data"]["paymentStatus"] == "paid"


def test_18_reviews_require_delivered_purchase_and_17_fail_without(client, admin, customer, make_user, make_product, place_order):
    p = make_product(stock=5, name="Reviewable Tee")
    pid, h = p["productId"], auth(customer["token"])
    body = {"rating": 4, "title": "Good", "comment": "Fits well."}
    assert client.post(f"/api/products/{pid}/reviews", json=body).status_code == 401
    assert client.post(f"/api/products/{pid}/reviews", headers=h, json=body).status_code == 403  # never bought
    order = place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 1}]).get_json()["data"]
    assert client.post(f"/api/products/{pid}/reviews", headers=h, json=body).status_code == 403  # ordered but not delivered
    assert client.get(f"/api/products/{pid}/reviews", headers=h).get_json()["data"]["viewer"]["canReview"] is False
    deliver(client, admin, order["id"])
    assert client.get(f"/api/products/{pid}/reviews", headers=h).get_json()["data"]["viewer"]["canReview"] is True
    assert client.post(f"/api/products/{pid}/reviews", headers=h, json={"rating": 9}).status_code == 400
    created = client.post(f"/api/products/{pid}/reviews", headers=h, json=body)
    review = created.get_json()["data"]
    assert created.status_code == 201 and review["verifiedPurchase"] and review["author"] == "Test"
    assert client.post(f"/api/products/{pid}/reviews", headers=h, json=body).status_code == 409  # one review per customer per product

    other = make_user(email="other@example.com")
    assert client.put(f"/api/reviews/{review['id']}", headers=auth(other["token"]), json={"rating": 1}).status_code == 403
    assert client.delete(f"/api/reviews/{review['id']}", headers=auth(other["token"])).status_code == 403
    edited = client.put(f"/api/reviews/{review['id']}", headers=h, json={"rating": 5, "comment": "Even better."}).get_json()["data"]
    assert edited["rating"] == 5 and edited["comment"] == "Even better."

    listing = client.get(f"/api/products/{pid}/reviews").get_json()["data"]
    assert listing["summary"] == {"average": 5.0, "count": 1, "breakdown": {"5": 1, "4": 0, "3": 0, "2": 0, "1": 0}}
    assert client.get("/api/products/reviewable-tee").get_json()["data"]["rating"] == {"average": 5.0, "count": 1}  # computed from real rows

    second = make_user(email="second@example.com")
    o2 = place_order(second["token"], [{"variantId": p["variantId"], "quantity": 1}]).get_json()["data"]
    deliver(client, admin, o2["id"])
    client.post(f"/api/products/{pid}/reviews", headers=auth(second["token"]), json={"rating": 2})
    assert client.get(f"/api/products/{pid}/reviews").get_json()["data"]["summary"]["average"] == 3.5

    assert client.get("/api/admin/reviews", headers=auth(admin["token"])).get_json()["meta"]["total"] == 2
    assert client.delete(f"/api/reviews/{review['id']}", headers=auth(admin["token"])).status_code == 200  # admin moderation
    assert client.get(f"/api/products/{pid}/reviews").get_json()["data"]["summary"]["count"] == 1
    assert client.delete(f"/api/reviews/{review['id']}", headers=auth(admin["token"])).status_code == 404
