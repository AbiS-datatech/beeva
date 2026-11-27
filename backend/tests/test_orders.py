import threading

from app.extensions import db
from app.models import Order, OrderItem, OrderStatusHistory
from tests.conftest import SHIPPING, auth, variant_stock


def first_variant(client, slug, **match):
    product = client.get(f"/api/products/{slug}").get_json()["data"]
    for v in product["variants"]:
        if v["stock"] > 0 and all(v[k] == val for k, val in match.items()):
            return product, v
    raise AssertionError(f"no in-stock variant for {slug}")


def test_08_cart_validation_uses_server_prices_and_stock(client, make_product):
    p = make_product(price="1500.00", stock=3)
    res = client.post("/api/cart/validate", json={"items": [{"variantId": p["variantId"], "quantity": 2, "unitPrice": 1}, {"variantId": 999999, "quantity": 1}]})
    body = res.get_json()["data"]
    assert res.status_code == 200
    ok, missing = body["items"]
    assert ok["unitPrice"] == 1500.0 and ok["available"] and ok["stock"] == 3  # client-sent unitPrice ignored
    assert missing["available"] is False and "not_found" in missing["issues"]
    assert body["totals"] == {"subtotal": 3000.0, "deliveryCharge": 0.0, "total": 3000.0, "itemCount": 2}
    over = client.post("/api/cart/validate", json={"items": [{"variantId": p["variantId"], "quantity": 9}]}).get_json()["data"]["items"][0]
    assert over["issues"] == ["insufficient_stock"] and over["maxQuantity"] == 3 and over["adjustedQuantity"] == 3
    legacy = client.post("/api/cart/validate", json={"items": [{"productId": p["productId"], "size": "M", "colour": "Black", "quantity": 1}]})
    assert legacy.get_json()["data"]["items"][0]["variantId"] == p["variantId"]  # cart lines without variantId resolve by product+size+colour
    assert client.post("/api/cart/validate", json={"items": []}).status_code == 400
    assert client.post("/api/cart/validate", json={"items": [{"variantId": 1, "quantity": 0}]}).status_code == 400


def test_09_valid_order_11_correct_totals_and_stock_deducted(client, customer, make_product, place_order):
    a, b = make_product(price="1200.00", stock=5, name="Tee A"), make_product(price="450.50", stock=4, name="Tee B", colour="White")
    res = place_order(customer["token"], [{"variantId": a["variantId"], "quantity": 2, "unitPrice": 1, "total": 1}, {"variantId": b["variantId"], "quantity": 1}], payment="demo", unitPrice=1, total=1)
    order = res.get_json()["data"]
    assert res.status_code == 201
    assert order["subtotal"] == 2850.5 and order["deliveryCharge"] == 0.0 and order["total"] == 2850.5  # 2*1200 + 450.50, client totals ignored
    assert order["status"] == "Pending" and order["paymentMethod"] == "demo" and order["paymentStatus"] == "demo_paid"
    assert order["orderNumber"].startswith("BEE-") and order["shipping"]["city"] == "Coimbatore"
    assert [(i["name"], i["quantity"], i["unitPrice"], i["lineTotal"]) for i in order["items"]] == [("Tee A", 2, 1200.0, 2400.0), ("Tee B", 1, 450.5, 450.5)]
    assert [h["status"] for h in order["history"]] == ["Pending"]
    assert variant_stock(a["variantId"]) == 3 and variant_stock(b["variantId"]) == 3


def test_delivery_rule_boundaries_are_exact_and_configurable(client, customer, make_product, place_order):
    cases = [("1998.99", "99.00"), ("1999.00", "99.00"), ("1999.01", "0.00"), ("500.00", "99.00")]
    for index, (price, delivery) in enumerate(cases):
        p = make_product(price=price, stock=5, name=f"Edge {index}", colour=f"C{index}")
        order = place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 1}]).get_json()["data"]
        assert order["deliveryCharge"] == float(delivery), (price, order)
        assert order["total"] == float(price) + float(delivery)


def test_10_insufficient_stock_rejected_atomically(client, customer, make_product, place_order):
    ok, scarce = make_product(price="900.00", stock=5, name="Plenty"), make_product(price="900.00", stock=1, name="Scarce", colour="Red")
    res = place_order(customer["token"], [{"variantId": ok["variantId"], "quantity": 2}, {"variantId": scarce["variantId"], "quantity": 2}])
    assert res.status_code == 409 and res.get_json()["error"]["code"] == "insufficient_stock"
    flagged = [i for i in res.get_json()["error"]["details"]["items"] if i["issues"]]
    assert flagged[0]["issues"] == ["insufficient_stock"]
    assert variant_stock(ok["variantId"]) == 5 and variant_stock(scarce["variantId"]) == 1  # nothing deducted
    assert Order.query.count() == 0
    over_max = make_product(price="100.00", stock=50, name="Plenty2", colour="Blue")
    assert place_order(customer["token"], [{"variantId": over_max["variantId"], "quantity": 11}]).status_code == 409  # per-item limit of 10


def test_order_validation_and_auth(client, customer, make_product):
    p = make_product(stock=5)
    items = [{"variantId": p["variantId"], "quantity": 1}]
    assert client.post("/api/orders", json={"items": items, "shipping": SHIPPING, "paymentMethod": "cod"}).status_code == 401
    h = auth(customer["token"])
    assert client.post("/api/orders", headers=h, json={"items": items, "shipping": SHIPPING, "paymentMethod": "card"}).status_code == 400
    assert client.post("/api/orders", headers=h, json={"items": items, "shipping": {**SHIPPING, "postalCode": "12"}, "paymentMethod": "cod"}).status_code == 400
    assert client.post("/api/orders", headers=h, json={"items": items, "shipping": {**SHIPPING, "phone": "abc"}, "paymentMethod": "cod"}).status_code == 400
    assert client.post("/api/orders", headers=h, json={"items": items, "paymentMethod": "cod"}).status_code == 400
    assert variant_stock(p["variantId"]) == 5


def test_12_cancellation_13_restores_stock_14_no_duplicate_restore(client, customer, make_product, place_order):
    p = make_product(price="800.00", stock=6)
    order = place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 4}]).get_json()["data"]
    assert variant_stock(p["variantId"]) == 2
    h = auth(customer["token"])
    res = client.patch(f"/api/orders/{order['id']}/cancel", headers=h, json={"reason": "Changed my mind"})
    cancelled = res.get_json()["data"]
    assert res.status_code == 200 and cancelled["status"] == "Cancelled" and cancelled["paymentStatus"] == "cancelled"
    assert variant_stock(p["variantId"]) == 6  # exact purchased quantity restored to the exact variant
    assert [h["status"] for h in cancelled["history"]] == ["Pending", "Cancelled"]
    again = client.patch(f"/api/orders/{order['id']}/cancel", headers=h, json={})
    assert again.status_code == 409 and again.get_json()["error"]["code"] == "already_cancelled"
    assert variant_stock(p["variantId"]) == 6  # not restored twice
    assert db.session.get(Order, order["id"]).stock_restored is True


def test_cancel_rules_confirmed_ok_shipped_blocked_other_user_hidden(client, customer, admin, make_user, make_product, place_order):
    p = make_product(stock=10)
    o1 = place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 1}]).get_json()["data"]
    o2 = place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 1}]).get_json()["data"]
    ah = auth(admin["token"])
    assert client.patch(f"/api/admin/orders/{o1['id']}/status", headers=ah, json={"status": "Confirmed"}).status_code == 200
    assert client.patch(f"/api/orders/{o1['id']}/cancel", headers=auth(customer["token"])).status_code == 200  # Confirmed can be cancelled
    client.patch(f"/api/admin/orders/{o2['id']}/status", headers=ah, json={"status": "Confirmed"})
    client.patch(f"/api/admin/orders/{o2['id']}/status", headers=ah, json={"status": "Shipped"})
    blocked = client.patch(f"/api/orders/{o2['id']}/cancel", headers=auth(customer["token"]))
    assert blocked.status_code == 409 and blocked.get_json()["error"]["code"] == "not_cancellable"
    stranger = make_user(email="stranger@example.com")
    assert client.patch(f"/api/orders/{o2['id']}/cancel", headers=auth(stranger["token"])).status_code == 404
    assert client.get(f"/api/orders/{o2['id']}", headers=auth(stranger["token"])).status_code == 404
    assert variant_stock(p["variantId"]) == 9  # o1 restored, o2 still held


def test_order_history_list_and_detail(client, customer, make_product, place_order):
    p = make_product(stock=10)
    for _ in range(3):
        place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 1}])
    listing = client.get("/api/orders?perPage=2", headers=auth(customer["token"])).get_json()
    assert listing["meta"]["total"] == 3 and len(listing["data"]) == 2 and listing["data"][0]["id"] > listing["data"][1]["id"]
    assert client.get(f"/api/orders/{listing['data'][0]['id']}", headers=auth(customer["token"])).get_json()["data"]["items"]
    assert client.get("/api/orders?status=Bogus", headers=auth(customer["token"])).status_code == 400


def test_snapshot_survives_product_edits_and_deletion(client, customer, admin, make_product, place_order):
    p = make_product(price="700.00", stock=5, name="Snapshot Tee")
    order = place_order(customer["token"], [{"variantId": p["variantId"], "quantity": 1}]).get_json()["data"]
    ah = auth(admin["token"])
    client.put(f"/api/admin/products/{p['productId']}", headers=ah, json={"name": "Renamed", "price": 9999})
    assert client.delete(f"/api/admin/products/{p['productId']}", headers=ah).status_code == 200
    item = client.get(f"/api/orders/{order['id']}", headers=auth(customer["token"])).get_json()["data"]["items"][0]
    assert item["name"] == "Snapshot Tee" and item["unitPrice"] == 700.0 and item["productId"] is None


def test_concurrent_orders_cannot_oversell_last_unit(app, make_user, make_product):
    """Two customers buy the last unit at the same moment: SELECT ... FOR UPDATE lets exactly one succeed."""
    p = make_product(price="500.00", stock=1, name="Last One")
    tokens = [make_user(email=f"racer{i}@example.com")["token"] for i in range(2)]
    results, barrier = [], threading.Barrier(2)

    def attempt(token):
        with app.app_context():
            client = app.test_client()
            barrier.wait()
            res = client.post("/api/orders", headers=auth(token), json={"items": [{"variantId": p["variantId"], "quantity": 1}], "shipping": SHIPPING, "paymentMethod": "cod"})
            results.append(res.status_code)
            db.session.remove()

    threads = [threading.Thread(target=attempt, args=(t,)) for t in tokens]
    [t.start() for t in threads]
    [t.join() for t in threads]
    assert sorted(results) == [201, 409], results
    db.session.rollback()  # fresh snapshot: the two requests ran on other connections
    assert variant_stock(p["variantId"]) == 0
    assert Order.query.count() == 1 and OrderItem.query.count() == 1
    assert OrderStatusHistory.query.count() == 1
