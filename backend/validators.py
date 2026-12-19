"""Shared validation rules for the clinic API. Change rules here, nowhere else."""
import re
import unicodedata
from datetime import datetime, timedelta, timezone
import html
from urllib.parse import urlparse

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

# ---------------- Clinic schedule rules ----------------
VALID_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
MIN_SLOT_MINUTES = 15
MAX_SLOT_MINUTES = 180
MAX_BREAKS = 1


def clock_to_minutes(v) -> int:
    """'10:00 AM' -> 600. Raises ValueError for anything that is not a real time."""
    try:
        dt = datetime.strptime(str(v).strip().upper(), "%I:%M %p")
    except ValueError:
        raise ValueError(f"'{v}' is not a valid time. Use a time like 10:00 AM.")
    return dt.hour * 60 + dt.minute


def minutes_to_clock(m: int) -> str:
    return datetime(2026, 1, 1, m // 60, m % 60).strftime("%I:%M %p")


def _check_date(d: str) -> str:
    d = str(d).strip()
    try:
        datetime.strptime(d, "%Y-%m-%d")
    except ValueError:
        raise ValueError(f"'{d}' is not a valid date (use YYYY-MM-DD).")
    return d

def build_day_hours(schedule: dict) -> dict:
    """Hours for each open day.
    Uses 'day_hours' when it exists; otherwise builds it from the older single schedule,
    so existing data keeps working until the admin edits a day."""
    dh = schedule.get("day_hours")
    if isinstance(dh, dict) and dh:
        return dh
    out = {}
    for d in schedule.get("working_days") or []:
        out[d] = {
            "opening_time": schedule.get("opening_time", "10:00 AM"),
            "closing_time": schedule.get("closing_time", "08:00 PM"),
            "break_periods": list(schedule.get("break_periods") or []),
        }
    return out


def _validate_day(label: str, d: dict, duration: int) -> dict:
    open_m = clock_to_minutes(d.get("opening_time"))
    close_m = clock_to_minutes(d.get("closing_time"))
    if close_m <= open_m:
        raise ValueError(f"{label}: Closing time must be later than opening time.")
    if open_m + duration > close_m:
        raise ValueError(f"{label}: The working day is too short for one slot of that length.")
    breaks = []
    for bp in d.get("break_periods") or []:
        start_m = clock_to_minutes(bp.get("start"))
        end_m = clock_to_minutes(bp.get("end"))
        if start_m == end_m:  # equal start and end means "no break"
            continue
        if end_m < start_m:
            raise ValueError(f"{label}: A break must start before it ends.")
        if start_m < open_m or end_m > close_m:
            raise ValueError(f"{label}: Break times must be within opening hours.")
        breaks.append({"start": minutes_to_clock(start_m), "end": minutes_to_clock(end_m)})
    if len(breaks) > MAX_BREAKS:
        raise ValueError(f"{label}: Only one break is allowed.")
    return {
        "opening_time": minutes_to_clock(open_m),
        "closing_time": minutes_to_clock(close_m),
        "break_periods": breaks,
    }


def _validate_with_day_hours(data: dict) -> dict:
    duration = data.get("slot_duration_minutes")
    if not isinstance(duration, int) or not (MIN_SLOT_MINUTES <= duration <= MAX_SLOT_MINUTES):
        raise ValueError(f"Slot length must be between {MIN_SLOT_MINUTES} and {MAX_SLOT_MINUTES} minutes.")
    raw = data.get("day_hours")
    if not isinstance(raw, dict):
        raise ValueError("Day hours are not in the expected format.")
    for key in raw:
        if key not in VALID_DAYS:
            raise ValueError(f"'{key}' is not a valid day name.")
    days_out = {}
    for name in VALID_DAYS:  # keeps weekday order
        if raw.get(name):
            days_out[name] = _validate_day(name, raw[name], duration)
    if not days_out:
        raise ValueError("Please choose at least one working day.")
    # Keep the older single-schedule fields in step (the public pages still read them until push 3)
    first = days_out[next(iter(days_out))]
    legacy = dict(data)
    legacy.pop("day_hours", None)
    legacy["working_days"] = list(days_out.keys())
    legacy["opening_time"] = first["opening_time"]
    legacy["closing_time"] = first["closing_time"]
    legacy["break_periods"] = first["break_periods"]
    checked = validate_schedule(legacy)  # also checks blocked dates, blocked slots and the notice text
    checked["day_hours"] = days_out
    return checked

def validate_schedule(data: dict) -> dict:
    """Checks and tidies a schedule before it is saved. Raises ValueError with a plain message."""
    if data.get("day_hours"):
        return _validate_with_day_hours(data)
    # Working days
    days = []
    for d in data.get("working_days") or []:
        name = str(d).strip().capitalize()
        if name not in VALID_DAYS:
            raise ValueError(f"'{d}' is not a valid day name.")
        if name not in days:
            days.append(name)
    if not days:
        raise ValueError("Please choose at least one working day.")
    data["working_days"] = days

    # Opening, closing, slot length
    open_m = clock_to_minutes(data.get("opening_time"))
    close_m = clock_to_minutes(data.get("closing_time"))
    if close_m <= open_m:
        raise ValueError("Closing time must be later than opening time.")
    duration = data.get("slot_duration_minutes")
    if not isinstance(duration, int) or not (MIN_SLOT_MINUTES <= duration <= MAX_SLOT_MINUTES):
        raise ValueError(f"Slot length must be between {MIN_SLOT_MINUTES} and {MAX_SLOT_MINUTES} minutes.")
    if open_m + duration > close_m:
        raise ValueError("The working day is too short for one slot of that length.")
    data["opening_time"] = minutes_to_clock(open_m)
    data["closing_time"] = minutes_to_clock(close_m)

    # Break (an equal start and end means "no break")
    breaks = []
    for bp in data.get("break_periods") or []:
        start_m = clock_to_minutes(bp.get("start"))
        end_m = clock_to_minutes(bp.get("end"))
        if start_m == end_m:
            continue
        if end_m < start_m:
            raise ValueError("A break must start before it ends.")
        if start_m < open_m or end_m > close_m:
            raise ValueError("Break times must be within opening hours.")
        breaks.append({"start": minutes_to_clock(start_m), "end": minutes_to_clock(end_m)})
    if len(breaks) > MAX_BREAKS:
        raise ValueError("Only one break is allowed.")
    data["break_periods"] = breaks

    # Blocked dates and slots
    dates = data.get("blocked_dates") or []
    if len(dates) > 366:
        raise ValueError("Too many blocked dates (maximum 366).")
    data["blocked_dates"] = [_check_date(d) for d in dates]

    slots = data.get("blocked_slots") or []
    if len(slots) > 500:
        raise ValueError("Too many blocked slots (maximum 500).")
    clean_slots = []
    for s in slots:
        clean_slots.append({
            "date": _check_date(s.get("date", "")),
            "time": minutes_to_clock(clock_to_minutes(s.get("time", ""))),
        })
    data["blocked_slots"] = clean_slots

    # Hours notice text
    notice = str(data.get("is_demo_hours_notice") or "").strip()
    if len(notice) > 200:
        raise ValueError("The hours notice is too long (maximum 200 characters).")
    data["is_demo_hours_notice"] = notice
    return data

    # ---------------- Clinic information rules ----------------
CLINIC_TEXT_RULES = {
    "name": ("Clinic name", 2, 60, False),
    "doctor_name": ("Doctor name", 2, 60, False),
    "doctor_title": ("Doctor title", 2, 50, False),
    "category": ("Category", 2, 40, False),
    "area": ("Area / City", 2, 60, False),
    "address": ("Address", 10, 250, False),
    "doctor_bio": ("Doctor bio", 10, 600, True),
    "hero_headline": ("Headline", 5, 90, False),
    "hero_subheadline": ("Subheadline", 5, 200, False),
}


def clean_text(label: str, v, min_len: int, max_len: int, multiline: bool = False) -> str:
    v = str(v or "")
    v = re.sub(r"[ \t]+", " ", v).strip() if multiline else re.sub(r"\s+", " ", v).strip()
    if len(v) < min_len:
        raise ValueError(f"{label} must be at least {min_len} characters.")
    if len(v) > max_len:
        raise ValueError(f"{label} is too long (maximum {max_len} characters).")
    if "<" in v or ">" in v:
        raise ValueError(f"{label} cannot contain the characters < or >.")
    return v


NO_PLACEHOLDER_FIELDS = {"name", "doctor_name", "area", "address"}


def validate_clinic_text(field_name: str, v) -> str:
    label, lo, hi, multiline = CLINIC_TEXT_RULES[field_name]
    value = clean_text(label, v, lo, hi, multiline)
    if field_name in NO_PLACEHOLDER_FIELDS and ("[" in value or "]" in value):
        raise ValueError(f"{label} still has placeholder text in [square brackets]. Please replace it with the real value.")
    return value


def normalize_whatsapp_mobile(v: str) -> str:
    """WhatsApp number: a mobile, 10 digits starting 6-9. Returns the 91XXXXXXXXXX form wa.me needs."""
    digits = extract_ten_digits(v)
    if len(digits) != 10:
        raise ValueError("WhatsApp number must contain exactly 10 digits (India, +91 assumed).")
    if digits[0] not in "6789":
        raise ValueError("WhatsApp number must be a mobile number starting with 6, 7, 8 or 9.")
    return f"91{digits}"


def _https_url(label: str, v, max_len: int) -> str:
    v = str(v or "").strip()
    if not v:
        raise ValueError(f"{label} is required.")
    if len(v) > max_len:
        raise ValueError(f"{label} is too long (maximum {max_len} characters).")
    p = urlparse(v)
    if p.scheme != "https" or not p.netloc:
        raise ValueError(f"{label} must start with https://")
    return v


def validate_maps_link(v) -> str:
    v = _https_url("Maps link", v, 500)
    p = urlparse(v)
    host = (p.hostname or "").lower()
    ok = (
        host == "maps.google.com"
        or (host in ("www.google.com", "google.com") and p.path.startswith("/maps"))
        or host in ("maps.app.goo.gl", "g.page")
        or (host == "goo.gl" and p.path.startswith("/maps"))
    )
    if not ok:
        raise ValueError("Maps link must be a Google Maps address (for example https://maps.app.goo.gl/… or https://www.google.com/maps/…).")
    return v


def validate_map_embed(v) -> str:
    """Accepts the link, or the whole <iframe ...> block Google gives, and keeps just the link."""
    raw = str(v or "").strip()
    if len(raw) > 2000:
        raise ValueError("Map embed is too long.")
    m = re.search(r'src\s*=\s*["\']([^"\']+)["\']', raw, re.I)
    link = html.unescape(m.group(1).strip() if m else raw)
    if len(link) > 1000:
        raise ValueError("Map embed link is too long.")
    p = urlparse(link)
    if p.scheme != "https" or (p.hostname or "").lower() not in ("www.google.com", "google.com") or not p.path.startswith("/maps/embed"):
        raise ValueError("Map embed must be a Google Maps embed address (https://www.google.com/maps/embed?…). In Google Maps choose Share → Embed a map → Copy HTML and paste it here.")
    return link


SOCIAL_PLATFORMS = ["Instagram", "Facebook", "YouTube", "LinkedIn"]


def validate_social_links(links) -> list:
    if not isinstance(links, list):
        raise ValueError("Social links are not in the expected format.")
    out, seen = [], set()
    for item in links:
        item = item or {}
        platform = str(item.get("platform", "")).strip()
        url = str(item.get("url", "")).strip()
        if not platform:
            raise ValueError("Please select a platform for each social link, or remove the empty row.")
        if platform not in SOCIAL_PLATFORMS:
            raise ValueError(f"'{platform}' is not a supported platform.")
        if platform in seen:
            raise ValueError(f"{platform} is added more than once. Please keep one link per platform.")
        seen.add(platform)
        if not url:
            raise ValueError(f"The {platform} link is empty. Please paste the link or remove that row.")
        out.append({"platform": platform, "url": _https_url(f"{platform} link", url, 200)})
    return out


def validate_rating_value(v):
    if v is None or not (0 <= float(v) <= 5):
        raise ValueError("Rating must be between 0 and 5.")
    return v


def validate_review_count_value(v):
    if v is None or int(v) < 0:
        raise ValueError("Review count cannot be negative.")
    return v

    # ---------------- Treatment rules ----------------
TREATMENT_CATEGORIES = [
    "Preventive & Diagnostic",
    "Restorative & General Dentistry",
    "Cosmetic & Smile Enhancement",
    "Orthodontics & Aligners",
    "Advanced & Surgical Care",
    "Paediatric (Kids) Dentistry",
]
SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def validate_treatment_data(data: dict) -> dict:
    out = dict(data)
    out["name"] = clean_text("Treatment name", data.get("name"), 3, 60)

    slug = str(data.get("slug") or "").strip().lower()
    if len(slug) < 3 or len(slug) > 50 or not SLUG_PATTERN.match(slug):
        raise ValueError("Web address must be 3 to 50 characters: lowercase letters, numbers and single hyphens, with no hyphen at either end.")
    out["slug"] = slug

    out["category"] = clean_text("Category", data.get("category"), 3, 40)

    out["short_description"] = clean_text("Short description", data.get("short_description"), 10, 160)
    out["full_description"] = clean_text("Full description", data.get("full_description"), 20, 500, multiline=True)

    duration = str(data.get("duration") or "").strip()
    if len(duration) > 40:
        raise ValueError("Duration text is too long (maximum 40 characters).")
    out["duration"] = duration

    image = str(data.get("image_url") or "").strip()
    if not image:
        raise ValueError("A treatment photo is required.")
    if len(image) > 500:
        raise ValueError("Photo link is too long (maximum 500 characters).")
    p = urlparse(image)
    if p.scheme not in ("http", "https") or not p.netloc:
        raise ValueError("Photo link must be a valid web address.")
    out["image_url"] = image

    highlights = [str(h).strip() for h in (data.get("highlights") or []) if str(h).strip()]
    if len(highlights) > 8:
        raise ValueError("You can add up to 8 highlights.")
    out["highlights"] = [clean_text("Highlight", h, 2, 60) for h in highlights]

    faqs = []
    for f in data.get("faqs") or []:
        q = str((f or {}).get("q", "")).strip()
        a = str((f or {}).get("a", "")).strip()
        if not q and not a:
            continue
        if not q or not a:
            raise ValueError("Each FAQ needs both a question and an answer.")
        faqs.append({
            "q": clean_text("Question", q, 5, 120),
            "a": clean_text("Answer", a, 5, 400, multiline=True),
        })
    if len(faqs) > 8:
        raise ValueError("You can add up to 8 FAQs.")
    out["faqs"] = faqs
    return out

    # ---------------- Gallery rules ----------------
GALLERY_CATEGORIES = ["Clinic Interior", "Treatment Suites", "Consultation", "Technology"]


def validate_gallery_data(data: dict) -> dict:
    out = dict(data)
    out["title"] = clean_text("Photo title", data.get("title"), 3, 60)

    category = str(data.get("category") or "").strip()
    if category not in GALLERY_CATEGORIES:
        raise ValueError("Please choose a category from the list.")
    out["category"] = category

    out["description"] = clean_text("Description", data.get("description"), 0, 160)

    image = str(data.get("image_url") or "").strip()
    if not image:
        raise ValueError("A photo is required.")
    if len(image) > 500:
        raise ValueError("Photo link is too long (maximum 500 characters).")
    p = urlparse(image)
    if p.scheme not in ("http", "https") or not p.netloc:
        raise ValueError("Photo link must be a valid web address.")
    out["image_url"] = image

    order = data.get("order")
    if isinstance(order, bool) or not isinstance(order, int) or not (0 <= order <= 999):
        raise ValueError("Order must be a whole number from 0 to 999.")
    return out