from flask import Flask, jsonify
from sqlalchemy import text

from .config import Config
from .extensions import cors, db, jwt
from .utils.errors import ApiError, error_response, register_error_handlers


def create_app(config_overrides=None):
    app = Flask(__name__)
    app.config.from_object(Config.load_secrets() if not config_overrides else Config)
    if config_overrides:
        app.config.update(config_overrides)

    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}}, allow_headers=["Content-Type", "Authorization"],
                  methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])

    @jwt.unauthorized_loader
    def missing_token(reason):
        return error_response(401, "unauthorized", "Authentication required. Please sign in.")

    @jwt.invalid_token_loader
    def invalid_token(reason):
        return error_response(401, "invalid_token", "Your session is not valid. Please sign in again.")

    @jwt.expired_token_loader
    def expired_token(header, payload):
        return error_response(401, "token_expired", "Your session has expired. Please sign in again.")

    register_error_handlers(app)

    from .routes import register_blueprints

    register_blueprints(app)

    @app.get("/api/health")
    def health():
        try:
            db.session.execute(text("SELECT 1"))
        except Exception:
            raise ApiError(503, "database_unavailable", "The database is not reachable.") from None
        return jsonify({"data": {"status": "ok"}})

    return app
