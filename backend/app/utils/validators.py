import re
from decimal import Decimal, InvalidOperation

from .errors import bad_request

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_RE = re.compile(r"^\+?[0-9][0-9\s-]{8,14}$")
POSTAL_RE = re.compile(r"^[1-9][0-9]{5}$")  # Indian PIN code


def json_body(request):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise bad_request("Request body must be a JSON object.")
    return data


def text(data, key, *, required=True, max_len=255, min_len=1, field=None):
    value = data.get(key)
    label = field or key
    if value is None or (isinstance(value, str) and not value.strip()):
        if required:
            raise bad_request(f"{label} is required.", {key: "required"})
        return None
    if not isinstance(value, str):
        raise bad_request(f"{label} must be text.", {key: "invalid"})
    value = value.strip()
    if len(value) < min_len or len(value) > max_len:
        raise bad_request(f"{label} must be {min_len}-{max_len} characters.", {key: "length"})
    return value


def email(data, key="email"):
    value = text(data, key, max_len=255).lower()
    if not EMAIL_RE.match(value):
        raise bad_request("Enter a valid email address.", {key: "invalid"})
    return value


def phone(data, key="phone", required=True):
    value = text(data, key, required=required, max_len=20)
    if value is not None and not PHONE_RE.match(value):
        raise bad_request("Enter a valid phone number.", {key: "invalid"})
    return value


def integer(data, key, *, minimum=None, maximum=None, required=True):
    value = data.get(key)
    if value is None:
        if required:
            raise bad_request(f"{key} is required.", {key: "required"})
        return None
    if isinstance(value, bool) or not isinstance(value, (int, str)):
        raise bad_request(f"{key} must be a whole number.", {key: "invalid"})
    try:
        number = int(value)
    except ValueError:
        raise bad_request(f"{key} must be a whole number.", {key: "invalid"}) from None
    if (minimum is not None and number < minimum) or (maximum is not None and number > maximum):
        raise bad_request(f"{key} is out of range.", {key: "range"})
    return number


def money(data, key, *, required=True, positive=True):
    value = data.get(key)
    if value is None or value == "":
        if required:
            raise bad_request(f"{key} is required.", {key: "required"})
        return None
    try:
        amount = Decimal(str(value)).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        raise bad_request(f"{key} must be an amount.", {key: "invalid"}) from None
    if positive and amount <= 0:
        raise bad_request(f"{key} must be greater than zero.", {key: "range"})
    return amount


def query_int(args, key, default, minimum=1, maximum=None):
    raw = args.get(key)
    if raw in (None, ""):
        return default
    try:
        number = int(raw)
    except ValueError:
        raise bad_request(f"{key} must be a whole number.", {key: "invalid"}) from None
    if number < minimum:
        raise bad_request(f"{key} must be at least {minimum}.", {key: "range"})
    return min(number, maximum) if maximum else number


def query_decimal(args, key):
    raw = args.get(key)
    if raw in (None, ""):
        return None
    try:
        return Decimal(raw)
    except InvalidOperation:
        raise bad_request(f"{key} must be a number.", {key: "invalid"}) from None
