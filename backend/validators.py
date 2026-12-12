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