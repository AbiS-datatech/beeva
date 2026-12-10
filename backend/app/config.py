import os
from decimal import Decimal
from urllib.parse import quote_plus

from dotenv import load_dotenv

load_dotenv()


def _required(name):
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"Missing required environment variable {name}. Copy .env.example to .env and set it.")
    return value


class Config:
    DEBUG = os.getenv("FLASK_ENV", "production") == "development"
    JSON_SORT_KEYS = False

    # Store rules
    FREE_DELIVERY_THRESHOLD = Decimal(os.getenv("FREE_DELIVERY_THRESHOLD", "1999"))
    DELIVERY_CHARGE = Decimal(os.getenv("DELIVERY_CHARGE", "99"))
    MAX_QUANTITY_PER_ITEM = int(os.getenv("MAX_QUANTITY_PER_ITEM", "10"))
    LOW_STOCK_THRESHOLD = int(os.getenv("LOW_STOCK_THRESHOLD", "5"))

    CORS_ORIGINS = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if origin.strip()]

    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
    "pool_pre_ping": True,
    "pool_recycle": 280,
    "connect_args": {
        "init_command": "SET time_zone = '+00:00'",
        "ssl": {
    "ca": os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "isrgrootx1.pem")
    )
},
    },
}
    @classmethod
    def load_secrets(cls):
        cls.SECRET_KEY = _required("SECRET_KEY")
        cls.JWT_SECRET_KEY = _required("JWT_SECRET_KEY")
        hours = float(os.getenv("JWT_ACCESS_TOKEN_HOURS", "12"))
        from datetime import timedelta

        cls.JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=hours)
        user, password = quote_plus(_required("DB_USER")), quote_plus(os.getenv("DB_PASSWORD", ""))
        host, port, name = os.getenv("DB_HOST", "localhost"), os.getenv("DB_PORT", "3306"), _required("DB_NAME")
        cls.SQLALCHEMY_DATABASE_URI = f"mysql+pymysql://{user}:{password}@{host}:{port}/{name}?charset=utf8mb4"
        return cls
