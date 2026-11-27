from flask import Blueprint, jsonify, request

from app.services import order_service
from app.utils import validators as v

cart_bp = Blueprint("cart", __name__, url_prefix="/api")


@cart_bp.post("/cart/validate")
def validate_cart():
    """Re-prices and stock-checks a Local Storage cart. Only variant ids/quantities are read; client prices are ignored."""
    data = v.json_body(request)
    return jsonify({"data": order_service.validate_cart(data.get("items"))})
