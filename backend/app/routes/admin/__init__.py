from flask import Blueprint, request

from app.utils.auth import verify_admin

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.before_request
def require_admin():
    """Every /api/admin/* request needs a valid JWT AND an admin role read from the database (401 / 403 otherwise)."""
    if request.method == "OPTIONS":  # CORS preflight carries no credentials
        return None
    verify_admin()
    return None


from . import categories, orders, products, reviews, stats, users  # noqa: E402,F401  (register routes on admin_bp)
