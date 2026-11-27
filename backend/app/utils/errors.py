from flask import jsonify
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    """An error with an HTTP status, a machine-readable code and a safe message."""

    def __init__(self, status, code, message, details=None):
        super().__init__(message)
        self.status, self.code, self.message, self.details = status, code, message, details


def bad_request(message, details=None, code="invalid_request"):
    return ApiError(400, code, message, details)


def unauthorized(message="Authentication required.", code="unauthorized"):
    return ApiError(401, code, message)


def forbidden(message="You do not have permission to do that."):
    return ApiError(403, "forbidden", message)


def not_found(message="Resource not found."):
    return ApiError(404, "not_found", message)


def conflict(message, code="conflict", details=None):
    return ApiError(409, code, message, details)


def error_response(status, code, message, details=None):
    body = {"error": {"code": code, "message": message}}
    if details is not None:
        body["error"]["details"] = details
    return jsonify(body), status


def register_error_handlers(app):
    @app.errorhandler(ApiError)
    def handle_api_error(error):
        return error_response(error.status, error.code, error.message, error.details)

    @app.errorhandler(HTTPException)
    def handle_http_error(error):
        code = {400: "invalid_request", 404: "not_found", 405: "method_not_allowed", 415: "unsupported_media_type"}.get(error.code, "http_error")
        return error_response(error.code, code, error.description)

    @app.errorhandler(Exception)
    def handle_unexpected(error):
        from app.extensions import db

        db.session.rollback()
        app.logger.exception("Unhandled error")
        return error_response(500, "server_error", "Something went wrong on our side. Please try again.")
