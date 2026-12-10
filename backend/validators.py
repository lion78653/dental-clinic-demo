"""Shared validation rules for the clinic API. Change rules here, nowhere else."""
import re
import unicodedata
from datetime import datetime, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))  # India has no daylight saving
MAX_BOOKING_DAYS_AHEAD = 90

EMAIL_PATTERN = re.compile(r"^[^@\s]+@([^@\s.]+\.)+[^@\s.]{2,}$")


def today_ist():
    return datetime.now(IST).date()


def extract_ten_digits(v: str) -> str:
    digits = re.sub(r"\D", "", v or "")
    return digits[-10:] if len(digits) >= 10 else ""


def validate_optional_email(v):
    # Blank is allowed; anything else must look like an email address.
    v = (v or "").strip()
    if v and not EMAIL_PATTERN.match(v):
        raise ValueError("Please enter a valid email address.")
    return v


def normalize_indian_mobile(v: str) -> str:
    """Patient mobile: exactly 10 digits, first digit 6-9. Pasted +91 or 0 prefixes are removed."""
    digits = extract_ten_digits(v)
    if len(digits) != 10:
        raise ValueError("Please enter all 10 digits of your mobile number.")
    if digits[0] not in "6789":
        raise ValueError("Mobile numbers start with 6, 7, 8 or 9. Please check the number.")
    return f"+91 {digits}"


def validate_person_name(v: str) -> str:
    v = re.sub(r"\s+", " ", (v or "").strip())
    if len(v) < 2:
        raise ValueError("Please enter your full name (at least 2 letters).")
    if len(v) > 100:
        raise ValueError("Name is too long (maximum 100 characters).")
    if not any(ch.isalpha() for ch in v):
        raise ValueError("Please enter your full name using letters.")
    for ch in v:
        if not (ch.isalpha() or ch in " .'’-" or unicodedata.category(ch).startswith("M")):
            raise ValueError("Name can only contain letters, spaces and . ' -")
    return v