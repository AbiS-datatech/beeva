from functools import wraps

from flask import g
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.extensions import db
from app.models import User
from .errors import forbidden, unauthorized


def _load_current_user():
    identity = get_jwt_identity()
    user = db.session.get(User, int(identity)) if identity is not None and str(identity).isdigit() else None
    if user is None or not user.is_active:
        raise unauthorized("Your account is no longer available. Please sign in again.", "invalid_token")
    g.current_user = user
    return user


def current_user():
    return g.current_user


def auth_required(fn):
    """Requires a valid JWT. The user is re-read from the database on every request."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        _load_current_user()
        return fn(*args, **kwargs)

    return wrapper


def verify_admin():
    """Backend admin check: valid JWT AND role == 'admin' in the database (never trusts the token's claims)."""
    verify_jwt_in_request()
    user = _load_current_user()
    if user.role != "admin":
        raise forbidden("Administrator access is required.")
    return user


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_admin()
        return fn(*args, **kwargs)

    return wrapper


def optional_user():
    """Returns the signed-in user or None (for public endpoints that personalise a little)."""
    verify_jwt_in_request(optional=True)
    identity = get_jwt_identity()
    if identity is None:
        return None
    user = db.session.get(User, int(identity))
    return user if user and user.is_active else None
