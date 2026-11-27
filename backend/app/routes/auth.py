import re

from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Address, User
from app.utils import validators as v
from app.utils.auth import auth_required, current_user
from app.utils.errors import bad_request, conflict, not_found, unauthorized

auth_bp = Blueprint("auth", __name__, url_prefix="/api")


def _token_response(user, status=200):
    token = create_access_token(identity=str(user.id), additional_claims={"role": user.role})
    return jsonify({"data": {"user": user.to_dict(), "token": token}}), status


def _check_password_strength(password):
    if not isinstance(password, str) or len(password) < 8 or len(password) > 128:
        raise bad_request("Password must be 8 to 128 characters.", {"password": "length"})
    if not (re.search(r"[A-Za-z]", password) and re.search(r"[0-9]", password)):
        raise bad_request("Password must include at least one letter and one number.", {"password": "weak"})


@auth_bp.post("/auth/register")
def register():
    """Public registration always creates a customer. Admins can only be created by seed_admin.py."""
    data = v.json_body(request)
    name = v.text(data, "name", max_len=100, min_len=2, field="Name")
    email = v.email(data)
    phone = v.phone(data, required=False)
    _check_password_strength(data.get("password"))
    if User.query.filter_by(email=email).first():
        raise conflict("An account with this email already exists.", "email_taken")
    user = User(name=name, email=email, phone=phone, role="customer")
    user.set_password(data["password"])
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise conflict("An account with this email already exists.", "email_taken") from None
    return _token_response(user, 201)


@auth_bp.post("/auth/login")
def login():
    data = v.json_body(request)
    email = v.email(data)
    password = data.get("password")
    user = User.query.filter_by(email=email).first()
    if not isinstance(password, str) or user is None or not user.is_active or not user.check_password(password):
        raise unauthorized("Incorrect email or password.", "invalid_credentials")
    return _token_response(user)


@auth_bp.get("/auth/me")
@auth_required
def me():
    return jsonify({"data": {"user": current_user().to_dict()}})


@auth_bp.put("/auth/me")
@auth_required
def update_me():
    data = v.json_body(request)
    user = current_user()
    if "name" in data:
        user.name = v.text(data, "name", max_len=100, min_len=2, field="Name")
    if "phone" in data:
        user.phone = v.phone(data, required=False)
    db.session.commit()
    return jsonify({"data": {"user": user.to_dict()}})


@auth_bp.post("/auth/logout")
@auth_required
def logout():
    # JWTs are stateless: the client discards the token. (A server-side token blocklist is a listed future improvement.)
    return jsonify({"data": {"loggedOut": True}})


@auth_bp.get("/addresses")
@auth_required
def list_addresses():
    rows = Address.query.filter_by(user_id=current_user().id).order_by(Address.id.desc()).limit(10).all()
    return jsonify({"data": [row.to_dict() for row in rows]})


@auth_bp.delete("/addresses/<int:address_id>")
@auth_required
def delete_address(address_id):
    row = Address.query.filter_by(id=address_id, user_id=current_user().id).first()
    if row is None:
        raise not_found("Address not found.")
    db.session.delete(row)
    db.session.commit()
    return jsonify({"data": {"deleted": True}})
