"""Creates (or updates) the first admin account from environment variables. No credentials live in the code.

Usage (PowerShell, from the backend folder, virtual environment active):
    python seed_admin.py
Reads ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD from .env or the environment.
"""
import os
import re
import sys

from app import create_app
from app.extensions import db
from app.models import User


def main():
    name, email, password = (os.getenv(key, "").strip() for key in ("ADMIN_NAME", "ADMIN_EMAIL", "ADMIN_PASSWORD"))
    if not (name and email and password):
        sys.exit("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.")
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        sys.exit("ADMIN_EMAIL is not a valid email address.")
    if len(password) < 10 or not (re.search(r"[A-Za-z]", password) and re.search(r"\d", password)):
        sys.exit("ADMIN_PASSWORD must be at least 10 characters and include letters and numbers.")

    app = create_app()
    with app.app_context():
        user = User.query.filter_by(email=email.lower()).first()
        if user:
            user.name, user.role, user.is_active = name, "admin", True
            action = "updated"
        else:
            user = User(name=name, email=email.lower(), role="admin")
            db.session.add(user)
            action = "created"
        user.set_password(password)
        db.session.commit()
        print(f"Admin account {action}: {user.email}")


if __name__ == "__main__":
    main()
