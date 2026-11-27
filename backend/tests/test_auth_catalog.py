from flask_jwt_extended import create_access_token

from tests.conftest import auth


def test_01_register_customer(client):
    res = client.post("/api/auth/register", json={"name": "New Person", "email": "New@Example.com", "password": "Passw0rd!x", "role": "admin"})
    assert res.status_code == 201
    data = res.get_json()["data"]
    assert data["user"]["email"] == "new@example.com"
    assert data["user"]["role"] == "customer"  # a role in the request body is ignored: only customers can self-register
    assert "password" not in str(data).lower() and "hash" not in str(data).lower()
    assert data["token"]


def test_02_login_ok_and_03_invalid_password(client, customer):
    ok = client.post("/api/auth/login", json={"email": customer["email"], "password": "Passw0rd!x"})
    assert ok.status_code == 200 and ok.get_json()["data"]["token"]
    bad = client.post("/api/auth/login", json={"email": customer["email"], "password": "wrong-password1"})
    assert bad.status_code == 401 and bad.get_json()["error"]["code"] == "invalid_credentials"
    unknown = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "Passw0rd!x"})
    assert unknown.status_code == 401 and unknown.get_json()["error"]["message"] == bad.get_json()["error"]["message"]


def test_04_duplicate_registration(client, customer):
    res = client.post("/api/auth/register", json={"name": "Again", "email": customer["email"].upper(), "password": "Passw0rd!x"})
    assert res.status_code == 409 and res.get_json()["error"]["code"] == "email_taken"


def test_register_validation(client):
    assert client.post("/api/auth/register", json={"name": "A", "email": "bad", "password": "Passw0rd!x"}).status_code == 400
    assert client.post("/api/auth/register", json={"name": "Valid Name", "email": "v@example.com", "password": "short1"}).status_code == 400
    assert client.post("/api/auth/register", json={"name": "Valid Name", "email": "v@example.com", "password": "onlyletters"}).status_code == 400
    assert client.post("/api/auth/register", data="not json", content_type="text/plain").status_code == 400


def test_me_requires_token_and_never_leaks_hash(client, customer):
    assert client.get("/api/auth/me").status_code == 401
    res = client.get("/api/auth/me", headers=auth(customer["token"]))
    assert res.status_code == 200 and "passwordHash" not in res.get_json()["data"]["user"] and "password_hash" not in res.get_data(as_text=True)
    assert client.get("/api/auth/me", headers=auth("garbage.token.value")).status_code == 401


def test_expired_token_is_401(app, client, customer):
    from datetime import timedelta
    token = create_access_token(identity=str(customer["id"]), expires_delta=timedelta(seconds=-5))
    res = client.get("/api/auth/me", headers=auth(token))
    assert res.status_code == 401 and res.get_json()["error"]["code"] == "token_expired"


def test_05_product_listing_and_06_details(client):
    res = client.get("/api/products?perPage=100")
    body = res.get_json()
    assert res.status_code == 200 and body["meta"]["total"] == 45 and len(body["data"]) == 45
    product = body["data"][0]
    assert {"id", "slug", "name", "price", "variants", "colors", "image", "rating", "stock"} <= set(product)
    detail = client.get(f"/api/products/{product['slug']}")
    assert detail.status_code == 200 and detail.get_json()["data"]["id"] == product["id"]
    assert client.get("/api/products/does-not-exist").status_code == 404


def test_pagination_and_every_product_has_variants_with_one_size_rule(client):
    first, second = client.get("/api/products?perPage=10&page=1").get_json(), client.get("/api/products?perPage=10&page=2").get_json()
    assert first["meta"]["totalPages"] == 5 and not {p["id"] for p in first["data"]} & {p["id"] for p in second["data"]}
    everything = client.get("/api/products?perPage=100").get_json()["data"]
    assert all(p["variants"] for p in everything)
    watch = next(p for p in everything if p["slug"] == "gold-milanese-watch")
    assert watch["sizes"] == [] and watch["variants"][0]["size"] == "One Size"  # accessories use "One Size", never NULL


def test_07_search_filters_and_sorting(client):
    get = lambda qs: client.get(f"/api/products?perPage=100&{qs}").get_json()
    assert get("section=accessories&category=watches")["meta"]["total"] == 1
    men = get("section=men")["data"]
    assert men and all(p["section"] == "men" or "men" in p["audience"] for p in men)
    assert all(p["section"] == "men" for p in get("section=men&category=clothing")["data"])
    assert all(p["section"] == "accessories" and "men" in p["audience"] for p in get("section=men&category=accessories")["data"])
    shirts = get("q=shirts")["data"]  # plural tolerated
    assert shirts and any(p["category"] == "shirts" for p in shirts)
    assert get("q=SAREE")["meta"]["total"] == get("q=saree")["meta"]["total"] >= 2
    assert get("q=zzzxyz")["meta"]["total"] == 0
    priced = get("minPrice=2000&maxPrice=5000")["data"]
    assert priced and all(2000 <= p["price"] <= 5000 for p in priced)
    assert all("M" in p["sizes"] for p in get("size=M")["data"])
    assert all(any(c["family"] == "Black" for c in p["colors"]) for p in get("colour=Black")["data"])
    assert all(p["stock"] == 0 for p in get("availability=out-of-stock")["data"]) and get("availability=out-of-stock")["data"]
    assert all(p["stock"] > 0 for p in get("availability=in-stock")["data"])
    assert get("collection=new-arrivals")["meta"]["total"] == 8
    assert all("wedding" in p["collections"] for p in get("collection=wedding")["data"])
    prices = [p["price"] for p in get("sort=price-asc")["data"]]
    assert prices == sorted(prices)
    assert [p["price"] for p in get("sort=price-desc")["data"]] == sorted(prices, reverse=True)
    assert get("sort=popular")["data"][0]["popularity"] == 100
    combined = get("section=men&q=shirt&size=M&sort=price-asc")["data"]
    assert combined and all("M" in p["sizes"] for p in combined) and [p["price"] for p in combined] == sorted(p["price"] for p in combined)
    assert client.get("/api/products?sort=bogus").status_code == 400
    assert client.get("/api/products?section=kids").status_code == 400
    assert client.get("/api/products?page=0").status_code == 400


def test_categories_and_collections(client):
    cats = client.get("/api/categories").get_json()["data"]
    assert len(cats) == 20 and sum(c["productCount"] for c in cats) == 45
    assert {c["slug"] for c in client.get("/api/collections").get_json()["data"]} == {"wedding", "party", "vacation", "everyday"}


def test_wishlist_add_remove_merge(client, customer):
    h = auth(customer["token"])
    assert client.get("/api/wishlist").status_code == 401
    first = client.post("/api/wishlist", headers=h, json={"productId": 1})
    again = client.post("/api/wishlist", headers=h, json={"productId": 1})
    assert first.status_code == 201 and again.status_code == 200 and again.get_json()["data"]["count"] == 1
    assert client.post("/api/wishlist", headers=h, json={"productId": 99999}).status_code == 404
    merged = client.post("/api/wishlist/merge", headers=h, json={"productIds": [1, 2, 3, 99999, 2]}).get_json()["data"]
    assert sorted(i["productId"] for i in merged["items"]) == [1, 2, 3]  # guest items kept, unknown ids ignored, no duplicates
    assert client.delete("/api/wishlist/2", headers=h).get_json()["data"]["count"] == 2
    assert client.delete("/api/wishlist/2", headers=h).status_code == 404
    assert client.post("/api/wishlist/merge", headers=h, json={"productIds": "x"}).status_code == 400
