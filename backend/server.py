from dotenv import load_dotenv
from pathlib import Path
import os

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import DuplicateKeyError
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator
from typing import List, Optional, Dict, Any, Literal
from datetime import datetime, timezone, timedelta
from validators import (
    IST,
    MAX_BOOKING_DAYS_AHEAD,
    today_ist,
    validate_optional_email,
    normalize_indian_mobile,
    validate_person_name,
    validate_schedule,
    build_day_hours,
    clean_text,
    validate_clinic_text,
    normalize_whatsapp_mobile,
    validate_maps_link,
    validate_map_embed,
    validate_social_links,
    validate_rating_value,
    validate_review_count_value,
    validate_treatment_data,
    TREATMENT_CATEGORIES,
    validate_gallery_data
)
import uuid
import secrets
import logging
import bcrypt
import jwt
import re

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'tooth_room_db')
client = AsyncIOMotorClient(mongo_url)
db = client[db_name]

# Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("tooth_room_api")

# Secrets must come from environment variables (no insecure fallbacks).
# The server refuses to start if they are missing or weak.
JWT_ALGORITHM = "HS256"
try:
    JWT_SECRET = os.environ["JWT_SECRET"]
    ADMIN_EMAIL = os.environ["ADMIN_EMAIL"].lower().strip()
    ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]
except KeyError as missing:
    raise RuntimeError(f"Missing required environment variable: {missing}")

if len(JWT_SECRET) < 32 or "change" in JWT_SECRET.lower() or "local_dev" in JWT_SECRET.lower():
    raise RuntimeError("JWT_SECRET is weak. Use a random value of at least 32 characters.")
if len(ADMIN_PASSWORD) < 12 or ADMIN_PASSWORD == "Admin@Clinic2026!":
    raise RuntimeError("ADMIN_PASSWORD is weak. Use at least 12 characters and not the template default.")

app = FastAPI(title="Dental Clinic API", version="1.0.0")
api_router = APIRouter(prefix="/api")
# ---- Rate limiting (change the numbers here whenever you like) ----
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter

LIMIT_LOGIN = "5/minute;30/hour"
LIMIT_BOOKING = "20/hour"
LIMIT_ENQUIRY = "5/hour"
LIMIT_LOOKUP = "30/minute"
LIMIT_SLOTS = "60/minute"
MAX_UPCOMING_PER_PHONE = 5

@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Too many requests. Please wait a few minutes and try again."},
    )

FIELD_LABELS = {
    "patient_name": "Name", "name": "Name", "phone": "Mobile number",
    "email": "Email", "notes": "Notes", "message": "Message",
    "treatment": "Treatment", "patient_type": "Patient type",
    "appointment_date": "Date", "appointment_time": "Time", "password": "Password",
}

@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    text = "Please check the information you entered and try again."
    try:
        errors = exc.errors()
        if errors:
            first = errors[0]
            loc = first.get("loc") or ()
            field = str(loc[-1]) if loc else ""
            label = FIELD_LABELS.get(field) or field.replace("_", " ").capitalize() or "This field"
            kind = first.get("type", "")
            if kind == "value_error":
                msg = str(first.get("msg", "")).replace("Value error, ", "", 1)
                if msg:
                    text = msg
            elif kind == "string_too_long":
                limit = (first.get("ctx") or {}).get("max_length")
                text = f"{label} is too long (maximum {limit} characters)." if limit else f"{label} is too long."
            elif kind == "missing":
                text = f"{label} is required."
            elif kind in ("literal_error", "enum"):
                text = f"{label} has an invalid value."
    except Exception:
        logging.getLogger("tooth_room_api").exception("Validation error handler failed")
    return JSONResponse(status_code=422, content={"detail": text})

# Local image upload storage — serves saved files back at /uploads/<filename>
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# CORS Setup
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
cors_env = os.environ.get('CORS_ORIGINS', '*')
if cors_env and cors_env != '*':
    origins.extend([o.strip() for o in cors_env.split(',') if o.strip()])

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if cors_env == '*' else origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------- Helper Functions -----------------

def _extract_ten_digits(v: str) -> str:
    digits = re.sub(r"\D", "", v or "")
    return digits[-10:] if len(digits) >= 10 else ""

def normalize_indian_phone(v: str) -> str:
    """Enforces exactly 10 digits and freezes the +91 (India) country code for display/tel: use."""
    digits = _extract_ten_digits(v)
    if len(digits) != 10:
        raise ValueError("Phone number must contain exactly 10 digits (India, +91 assumed).")
    return f"+91 {digits}"

def normalize_whatsapp_number(v: str) -> str:
    """Same 10-digit rule, but returns the raw-digit format wa.me links require (no + or space)."""
    digits = _extract_ten_digits(v)
    if len(digits) != 10:
        raise ValueError("WhatsApp number must contain exactly 10 digits (India, +91 assumed).")
    return f"91{digits}"

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False

def create_access_token(user_id: str, email: str, role: str = "admin") -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"email": payload["email"]})
        if not user:
            raise HTTPException(status_code=401, detail="User account not found")
        user["id"] = str(user.get("_id", user.get("id", "")))
        user.pop("_id", None)
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired, please log in again")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid authentication token")

REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no I, L, O, 0, 1 (look-alikes)
REF_PATTERN = re.compile(r"^TR-[A-HJKMNP-Z2-9]{10}$")

def generate_reference_id() -> str:
    # Random, unguessable reference like TR-K7M2QX9PA4
    return "TR-" + "".join(secrets.choice(REF_ALPHABET) for _ in range(10))

def mask_name(name: str) -> str:
    # "Rahul Sharma" -> "Ra*** Sh***"
    parts = (name or "").strip().split()
    return " ".join((p[:2] if len(p) > 2 else p[:1]) + "***" for p in parts)

# ----------------- Pydantic Models -----------------

class LoginRequest(BaseModel):
    email: str = Field(max_length=128)
    password: str = Field(max_length=128)

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str

class AppointmentCreate(BaseModel):
    patient_name: str = Field(max_length=100)
    phone: str = Field(max_length=30)
    email: Optional[str] = Field(default="", max_length=254)
    patient_type: Literal["new", "existing"] = "new"
    treatment: str = Field(max_length=150)
    appointment_date: str = Field(max_length=10)  # YYYY-MM-DD
    appointment_time: str = Field(max_length=20)  # e.g. "10:30 AM"
    notes: Optional[str] = Field(default="", max_length=150)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        return validate_optional_email(v)

    @field_validator("patient_name")
    @classmethod
    def validate_name(cls, v):
        return validate_person_name(v)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        return normalize_indian_mobile(v)

class AppointmentStatusUpdate(BaseModel):
    status: str  # PENDING, CONFIRMED, COMPLETED, CANCELLED, RESCHEDULED
    admin_notes: Optional[str] = None
    appointment_date: Optional[str] = None
    appointment_time: Optional[str] = None

class ContactEnquiryCreate(BaseModel):
    name: str = Field(max_length=100)
    phone: str = Field(max_length=30)
    email: Optional[str] = Field(default="", max_length=254)
    message: str = Field(max_length=300)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        return validate_optional_email(v)

    @field_validator("name")
    @classmethod
    def validate_name(cls, v):
        return validate_person_name(v)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        return normalize_indian_mobile(v)

class ScheduleSettings(BaseModel):
    working_days: List[str] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    opening_time: str = "10:00 AM"
    closing_time: str = "08:00 PM"
    slot_duration_minutes: int = 30
    break_periods: List[Dict[str, str]] = [{"start": "01:30 PM", "end": "02:30 PM"}]
    day_hours: Optional[Dict[str, Any]] = None  # per-day hours; built from the fields above when missing
    blocked_dates: List[str] = []  # YYYY-MM-DD
    blocked_slots: List[Dict[str, str]] = []  # [{"date": "2026-06-15", "time": "11:00 AM"}]
    is_demo_hours_notice: str = "Sample configurable clinic hours for demonstration. Customizable via Admin Panel."

class ClinicInfo(BaseModel):
    name: str = "Your Dental Clinic"
    doctor_name: str = "Dr. [Doctor Name]"
    doctor_title: str = "Owner & Head Dentist"
    doctor_bio: str = "Our practice is led by a dedicated dentist committed to gentle, modern, patient-focused care in a warm and welcoming environment."
    category: str = "Dental Clinic"
    address: str = "[Clinic Address Line, Area, City, State PIN, Country]"
    area: str = "[Area, City]"
    phone: str = "+00 00000 00000"
    whatsapp: str = "910000000000"
    email: str = "info@yourclinic.com"
    rating: float = 5.0
    review_count: int = 0
    instagram: str = "@yourclinic"
    instagram_url: str = "https://instagram.com/"
    linkedin: str = "[Doctor Name] - Dentist"
    social_links: List[Dict[str, str]] = []  # [{"platform": "Instagram", "url": "https://..."}]
    google_maps_url: str = "https://maps.google.com/?q=Your+Dental+Clinic"
    google_maps_embed: str = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3784.4!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sYour%20Dental%20Clinic!5e0!3m2!1sen!2sus!4v1710000000000!5m2!1sen!2sus"
    hero_headline: str = "Gentle, Modern Dental Care Tailored To Your Smile"
    hero_subheadline: str = "Experience compassionate, high-standard dentistry in a comfortable clinic environment."

    @field_validator("phone")
    @classmethod
    def validate_clinic_phone(cls, v):
        return normalize_indian_phone(v)

    @field_validator("whatsapp")
    @classmethod
    def validate_clinic_whatsapp(cls, v):
        return normalize_whatsapp_mobile(v)

    @field_validator("name", "doctor_name", "doctor_title", "category", "area", "address",
                     "doctor_bio", "hero_headline", "hero_subheadline")
    @classmethod
    def validate_clinic_text_fields(cls, v, info):
        return validate_clinic_text(info.field_name, v)

    @field_validator("email")
    @classmethod
    def validate_clinic_email(cls, v):
        return validate_optional_email(v)

    @field_validator("rating")
    @classmethod
    def validate_clinic_rating(cls, v):
        return validate_rating_value(v)

    @field_validator("review_count")
    @classmethod
    def validate_clinic_review_count(cls, v):
        return validate_review_count_value(v)

    @field_validator("social_links")
    @classmethod
    def validate_clinic_social_links(cls, v):
        return validate_social_links(v)

    @field_validator("google_maps_url")
    @classmethod
    def validate_clinic_maps_url(cls, v):
        return validate_maps_link(v)

    @field_validator("google_maps_embed")
    @classmethod
    def validate_clinic_map_embed(cls, v):
        return validate_map_embed(v)

class TreatmentModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    slug: str
    name: str
    category: str
    short_description: str
    full_description: str
    image_url: str
    is_featured: bool = True
    highlights: List[str] = []
    faqs: List[Dict[str, str]] = []
    duration: Optional[str] = "30 - 60 mins"

class GalleryItemModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    category: str  # Clinic Interior, Treatment Suite, Consultation, Technology
    image_url: str
    description: Optional[str] = ""
    order: int = 0

class TestimonialModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    author_name: str
    rating: int = 5
    review_text: str
    treatment_tag: Optional[str] = "Dental Care"
    source: str = "Google Review"
    is_verified: bool = True
    display: bool = True
    date: str = "Recent"

# ----------------- Time & Slot Utility -----------------

def parse_time_str(time_str: str) -> datetime:
    return datetime.strptime(time_str.strip(), "%I:%M %p")

def format_time(dt: datetime) -> str:
    return dt.strftime("%I:%M %p").lstrip("0")

def time_to_minutes(time_str: str) -> int:
    # "10:30 AM" -> 630
    dt = datetime.strptime(time_str.strip(), "%I:%M %p")
    return dt.hour * 60 + dt.minute

def generate_slots_for_day(schedule: dict, day_name: Optional[str] = None) -> List[str]:
    hours = schedule
    if day_name is not None:
        hours = build_day_hours(schedule).get(day_name)
        if not hours:
            return []
    start_min = time_to_minutes(hours.get("opening_time", "10:00 AM"))
    end_min = time_to_minutes(hours.get("closing_time", "08:00 PM"))
    try:
        duration = int(schedule.get("slot_duration_minutes") or 30)
    except (TypeError, ValueError):
        duration = 30
    if duration < 5:
        duration = 30  # safety net: a bad stored value can never make this loop run forever

    breaks = []
    for bp in hours.get("break_periods") or []:
        try:
            b_start = time_to_minutes(bp["start"])
            b_end = time_to_minutes(bp["end"])
            breaks.append((b_start, b_end))
        except Exception:
            pass

    slots = []
    curr = start_min
    while curr + duration <= end_min:
        in_break = False
        for (b_start, b_end) in breaks:
            if b_start <= curr < b_end:
                in_break = True
                break
        if not in_break:
            slot_dt = datetime(2026, 1, 1, curr // 60, curr % 60)
            slots.append(slot_dt.strftime("%I:%M %p"))
        curr += duration
    return slots

# ----------------- Auth Routes -----------------

@api_router.post("/auth/login")
@limiter.limit(LIMIT_LOGIN)
async def login(request: Request, payload: LoginRequest, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user_id = str(user.get("_id", user.get("id", "")))
    token = create_access_token(user_id=user_id, email=email, role=user.get("role", "admin"))
    
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=86400,
        path="/"
    )
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "email": user["email"],
            "name": user.get("name", "Clinic Administrator"),
            "role": user.get("role", "admin")
        }
    }

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {"user": user}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"message": "Logged out successfully"}

# ----------------- Public Endpoints -----------------

@api_router.get("/clinic-info")
async def get_public_clinic_info():
    info = await db.clinic_info.find_one({}, {"_id": 0})
    if not info:
        info = ClinicInfo().model_dump()
    # Live review count reflects testimonials currently displayed on the site
    live_review_count = await db.testimonials.count_documents({"display": True})
    info["review_count"] = live_review_count if live_review_count > 0 else info.get("review_count", 0)
    return info

@api_router.get("/treatments")
async def get_treatments(category: Optional[str] = None, featured_only: Optional[bool] = False):
    query = {}
    if category and category != "All":
        query["category"] = category
    if featured_only:
        query["is_featured"] = True
    treatments = await db.treatments.find(query, {"_id": 0}).to_list(100)
    return treatments

@api_router.get("/treatments/{slug}")
async def get_treatment_by_slug(slug: str):
    treatment = await db.treatments.find_one({"slug": slug}, {"_id": 0})
    if not treatment:
        raise HTTPException(status_code=404, detail="Treatment not found")
    return treatment

@api_router.get("/gallery")
async def get_gallery(category: Optional[str] = None):
    query = {}
    if category and category != "All":
        query["category"] = category
    items = await db.gallery.find(query, {"_id": 0}).sort("order", 1).to_list(100)
    return items

@api_router.get("/testimonials")
async def get_testimonials():
    items = await db.testimonials.find({"display": True}, {"_id": 0}).to_list(100)
    return items

@api_router.get("/schedule/public")
async def get_public_schedule():
    schedule = await db.schedule_settings.find_one({}, {"_id": 0})
    if not schedule:
        schedule = ScheduleSettings().model_dump()
    return {
        "working_days": schedule.get("working_days", []),
        "opening_time": schedule.get("opening_time", "10:00 AM"),
        "closing_time": schedule.get("closing_time", "08:00 PM"),
        "day_hours": build_day_hours(schedule),
        "is_demo_hours_notice": schedule.get("is_demo_hours_notice", "Sample clinic demo hours.")
    }

@api_router.get("/appointments/available-slots")
@limiter.limit(LIMIT_SLOTS)
async def get_available_slots(request: Request, date: Optional[str] = None, date_str: Optional[str] = None):
    chosen_date = date or date_str
    if not chosen_date:
        raise HTTPException(status_code=400, detail="Date parameter is required (e.g. ?date=YYYY-MM-DD)")
    
    # Validate date format YYYY-MM-DD
    try:
        req_date = datetime.strptime(chosen_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    # Check if date is in past
    today = today_ist()
    if req_date < today:
        return {"date": chosen_date, "available_slots": [], "slots": [], "message": "Cannot book appointments in the past"}
    if req_date > today + timedelta(days=MAX_BOOKING_DAYS_AHEAD):
        return {"date": chosen_date, "available_slots": [], "slots": [], "message": f"Appointments can be booked up to {MAX_BOOKING_DAYS_AHEAD} days ahead"}
    
    # Get schedule settings
    schedule = await db.schedule_settings.find_one({}, {"_id": 0})
    if not schedule:
        schedule = ScheduleSettings().model_dump()
    
    day_name = req_date.strftime("%A")
    if day_name not in build_day_hours(schedule):
        return {"date": chosen_date, "day": day_name, "available_slots": [], "message": f"Clinic is closed on {day_name}s", "slots": []}
    
    if chosen_date in schedule.get("blocked_dates", []):
        return {"date": chosen_date, "day": day_name, "available_slots": [], "message": "Clinic is closed or fully booked on this date", "slots": []}
    
    all_slots = generate_slots_for_day(schedule, day_name)
    
    # Find already booked slots on this date (not cancelled)
    booked_cursor = db.appointments.find({
        "appointment_date": chosen_date,
        "status": {"$ne": "CANCELLED"}
    }, {"appointment_time": 1, "_id": 0})
    booked_appointments = await booked_cursor.to_list(500)
    booked_times = {app["appointment_time"].strip() for app in booked_appointments}
    
    # Check explicitly blocked slots by admin for this date
    blocked_slots = schedule.get("blocked_slots", [])
    blocked_times_for_date = {
        bs["time"].strip() for bs in blocked_slots if bs.get("date") == chosen_date
    }
    
    now_minutes = None
    if req_date == today:
        _now = datetime.now(IST)
        now_minutes = _now.hour * 60 + _now.minute

    slots_result = []
    for slot in all_slots:
        is_booked = slot.strip() in booked_times
        is_blocked = slot.strip() in blocked_times_for_date
        is_past = now_minutes is not None and time_to_minutes(slot) <= now_minutes
        slots_result.append({
            "time": slot,
            "available": not (is_booked or is_blocked or is_past),
            "reason": "Time Passed" if is_past else ("Already Booked" if is_booked else ("Blocked by Clinic" if is_blocked else "Available"))
        })
        
    return {
        "date": chosen_date,
        "day": day_name,
        "total_slots": len(slots_result),
        "available_count": sum(1 for s in slots_result if s["available"]),
        "slots": slots_result
    }

@api_router.post("/appointments")
@limiter.limit(LIMIT_BOOKING)
async def create_appointment(request: Request, payload: AppointmentCreate):
    # Validate required fields
    if not payload.patient_name.strip():
        raise HTTPException(status_code=400, detail="Patient full name is required")
    if not payload.phone.strip() or len(payload.phone.strip()) < 8:
        raise HTTPException(status_code=400, detail="Valid phone number is required")
    if not payload.treatment.strip():
        raise HTTPException(status_code=400, detail="Please select a treatment/reason for visit")
    
    try:
        app_date = datetime.strptime(payload.appointment_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid appointment date format")
        
    today = today_ist()
    if app_date < today:
        raise HTTPException(status_code=400, detail="Appointment date cannot be in the past")
    if app_date > today + timedelta(days=MAX_BOOKING_DAYS_AHEAD):
        raise HTTPException(status_code=400, detail=f"Appointments can only be booked up to {MAX_BOOKING_DAYS_AHEAD} days in advance")
    
    # Validate against clinic schedule settings
    schedule = await db.schedule_settings.find_one({}, {"_id": 0})
    if not schedule:
        schedule = ScheduleSettings().model_dump()
        
    day_name = app_date.strftime("%A")
    if day_name not in build_day_hours(schedule):
        raise HTTPException(status_code=400, detail=f"Clinic is closed on {day_name}s")
        
    if payload.appointment_date in schedule.get("blocked_dates", []):
        raise HTTPException(status_code=400, detail="Clinic is closed or fully booked on this date")
        
        all_valid_slots = generate_slots_for_day(schedule, day_name)
    if payload.appointment_time.strip() not in all_valid_slots:
        raise HTTPException(status_code=400, detail=f"The requested slot {payload.appointment_time} is outside clinic operating hours")

    # Per-phone limit: one number can't hold too many upcoming appointments
    upcoming_count = await db.appointments.count_documents({
        "phone": payload.phone.strip(),
        "status": {"$in": ["PENDING", "CONFIRMED", "RESCHEDULED"]},
        "appointment_date": {"$gte": today.isoformat()},
    })
    if upcoming_count >= MAX_UPCOMING_PER_PHONE:
        raise HTTPException(
            status_code=400,
            detail="This phone number already has the maximum number of upcoming appointments. Please call the clinic for help.",
        )

    if app_date == today:
        now_ist = datetime.now(IST)
        if time_to_minutes(payload.appointment_time) <= now_ist.hour * 60 + now_ist.minute:
            raise HTTPException(status_code=400, detail="That time has already passed. Please choose a later slot today.")

    # Check double booking (not cancelled)
    existing = await db.appointments.find_one({
        "appointment_date": payload.appointment_date,
        "appointment_time": payload.appointment_time.strip(),
        "status": {"$ne": "CANCELLED"}
    })
    if existing:
        raise HTTPException(status_code=409, detail=f"The slot {payload.appointment_time} on {payload.appointment_date} has just been reserved. Please select another slot.")
    
    ref_id = generate_reference_id()
    
    appointment_doc = {
        "id": str(uuid.uuid4()),
        "reference_id": ref_id,
        "patient_name": payload.patient_name.strip(),
        "phone": payload.phone.strip(),
        "email": payload.email.strip() if payload.email else "",
        "patient_type": payload.patient_type,
        "treatment": payload.treatment,
        "appointment_date": payload.appointment_date,
        "appointment_time": payload.appointment_time.strip(),
        "notes": payload.notes.strip() if payload.notes else "",
        "status": "PENDING",  # Clearly marked as PENDING as per requirements
        "status_display": "Pending Clinic Confirmation",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "admin_notes": "",
        "is_active": True
    }
    
    try:
        await db.appointments.insert_one(appointment_doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail=f"The slot {payload.appointment_time} on {payload.appointment_date} has just been reserved. Please select another slot.")
    appointment_doc.pop("_id", None)
    
    return {
        "success": True,
        "reference_id": ref_id,
        "message": "Appointment request submitted successfully. It is currently PENDING confirmation from the clinic.",
        "appointment": appointment_doc
    }

@api_router.get("/appointments/lookup/{reference_id}")
@limiter.limit(LIMIT_LOOKUP)
async def lookup_appointment(request: Request, reference_id: str):
    not_found = HTTPException(status_code=404, detail="No appointment found with this reference ID.")
    ref_clean = reference_id.strip().upper()
    if not REF_PATTERN.match(ref_clean):
        raise not_found
    app_doc = await db.appointments.find_one({"reference_id": ref_clean}, {"_id": 0})
    if not app_doc:
        raise not_found
    # Public response: minimal on purpose. No phone, email, notes or admin notes.
    return {
        "reference_id": app_doc.get("reference_id"),
        "status": app_doc.get("status"),
        "treatment": app_doc.get("treatment"),
        "appointment_date": app_doc.get("appointment_date"),
        "appointment_time": app_doc.get("appointment_time"),
        "patient_name": mask_name(app_doc.get("patient_name")),
    }

@api_router.post("/enquiries")
@limiter.limit(LIMIT_ENQUIRY)
async def create_enquiry(request: Request, payload: ContactEnquiryCreate):
    if not payload.name.strip():
        raise HTTPException(status_code=400, detail="Name is required")
    if not payload.phone.strip():
        raise HTTPException(status_code=400, detail="Phone number is required")
    if not payload.message.strip():
        raise HTTPException(status_code=400, detail="Message is required")
        
    enquiry_doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "phone": payload.phone.strip(),
        "email": payload.email.strip() if payload.email else "",
        "message": payload.message.strip(),
        "status": "NEW",  # NEW, CONTACTED, ARCHIVED
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.enquiries.insert_one(enquiry_doc)
    enquiry_doc.pop("_id", None)
    return {"success": True, "message": "Enquiry sent successfully. The clinic will get back to you shortly."}

# ----------------- Admin Protected Endpoints -----------------

@api_router.get("/admin/dashboard-stats")
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    total_appointments = await db.appointments.count_documents({})
    today_appointments = await db.appointments.count_documents({"appointment_date": today_str})
    pending_count = await db.appointments.count_documents({"status": "PENDING"})
    confirmed_count = await db.appointments.count_documents({"status": "CONFIRMED"})
    completed_count = await db.appointments.count_documents({"status": "COMPLETED"})
    cancelled_count = await db.appointments.count_documents({"status": "CANCELLED"})
    new_enquiries = await db.enquiries.count_documents({"status": "NEW"})
    
    # Recent 5 appointments
    recent_appointments = await db.appointments.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)
    
    return {
        "total_appointments": total_appointments,
        "today_appointments": today_appointments,
        "pending_count": pending_count,
        "confirmed_count": confirmed_count,
        "completed_count": completed_count,
        "cancelled_count": cancelled_count,
        "new_enquiries": new_enquiries,
        "recent_appointments": recent_appointments
    }

@api_router.get("/admin/appointments")
async def get_admin_appointments(
    status: Optional[str] = None,
    date_filter: Optional[str] = None,
    search: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    query = {}
    if status and status != "ALL":
        query["status"] = status
    if date_filter:
        query["appointment_date"] = date_filter
    if search:
        regex = {"$regex": re.escape(search.strip()), "$options": "i"}
        query["$or"] = [
            {"patient_name": regex},
            {"phone": regex},
            {"reference_id": regex},
            {"treatment": regex}
        ]
        
    items = await db.appointments.find(query, {"_id": 0}).sort("appointment_date", -1).to_list(500)
    return items

@api_router.patch("/admin/appointments/{appointment_id}/status")
async def update_appointment_status(
    appointment_id: str,
    payload: AppointmentStatusUpdate,
    user: dict = Depends(get_current_user)
):
    valid_statuses = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "RESCHEDULED"]
    if payload.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of {valid_statuses}")
        
    update_data = {
        "status": payload.status,
        "is_active": payload.status != "CANCELLED",
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if payload.admin_notes is not None:
        update_data["admin_notes"] = payload.admin_notes
    if payload.appointment_date:
        update_data["appointment_date"] = payload.appointment_date
    if payload.appointment_time:
        update_data["appointment_time"] = payload.appointment_time
        
    try:
        res = await db.appointments.update_one(
            {"id": appointment_id},
            {"$set": update_data}
        )
    except DuplicateKeyError:
        raise HTTPException(status_code=409, detail="That date/time slot is already taken by another active appointment. Please choose a different slot.")
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")
        
    updated = await db.appointments.find_one({"id": appointment_id}, {"_id": 0})
    return {"success": True, "appointment": updated}

@api_router.delete("/admin/appointments/{appointment_id}")
async def delete_appointment(appointment_id: str, user: dict = Depends(get_current_user)):
    res = await db.appointments.delete_one({"id": appointment_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return {"success": True, "message": "Appointment deleted"}

# --- Admin Schedule Management ---

@api_router.get("/admin/schedule")
async def get_admin_schedule(user: dict = Depends(get_current_user)):
    schedule = await db.schedule_settings.find_one({}, {"_id": 0})
    if not schedule:
        schedule = ScheduleSettings().model_dump()
    return schedule

@api_router.put("/admin/schedule")
async def update_admin_schedule(payload: ScheduleSettings, user: dict = Depends(get_current_user)):
    data = payload.model_dump()
    try:
        data = validate_schedule(data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    data["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.schedule_settings.update_one({}, {"$set": data}, upsert=True)
    return {"success": True, "schedule": data}

# --- Admin Content Management ---

@api_router.get("/admin/content")
async def get_admin_content(user: dict = Depends(get_current_user)):
    info = await db.clinic_info.find_one({}, {"_id": 0})
    if not info:
        info = ClinicInfo().model_dump()
    return info

@api_router.put("/admin/content")
async def update_admin_content(payload: ClinicInfo, user: dict = Depends(get_current_user)):
    data = payload.model_dump()
    data["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.clinic_info.update_one({}, {"$set": data}, upsert=True)
    return {"success": True, "content": data}

# --- Admin Treatments Management ---

def _norm_cat(s: str) -> str:
    return re.sub(r"\s*&\s*", " & ", re.sub(r"\s+", " ", str(s or ""))).strip().lower()


async def canonical_category(category: str) -> str:
    """If the name matches an existing category (ignoring capitals and spacing), use the existing spelling."""
    known = list(TREATMENT_CATEGORIES) + [c for c in await db.treatments.distinct("category") if c]
    for k in known:
        if _norm_cat(k) == _norm_cat(category):
            return k
    return category

def checked_treatment(payload: TreatmentModel) -> dict:
    try:
        return validate_treatment_data(payload.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


async def ensure_unique_slug(slug: str, exclude_id: Optional[str] = None):
    query = {"slug": slug}
    if exclude_id:
        query["id"] = {"$ne": exclude_id}
    if await db.treatments.find_one(query, {"_id": 1}):
        raise HTTPException(status_code=400, detail="This web address is already used by another treatment. Please choose a different one.")

@api_router.post("/admin/treatments")
async def add_treatment(payload: TreatmentModel, user: dict = Depends(get_current_user)):
    data = checked_treatment(payload)
    data["category"] = await canonical_category(data["category"])
    await ensure_unique_slug(data["slug"])
    await db.treatments.insert_one(data)
    data.pop("_id", None)
    return {"success": True, "treatment": data}

@api_router.put("/admin/treatments/{treatment_id}")
async def update_treatment(treatment_id: str, payload: TreatmentModel, user: dict = Depends(get_current_user)):
    data = checked_treatment(payload)
    data["category"] = await canonical_category(data["category"])
    await ensure_unique_slug(data["slug"], exclude_id=treatment_id)
    data["id"] = treatment_id
    await db.treatments.update_one({"id": treatment_id}, {"$set": data}, upsert=True)
    return {"success": True, "treatment": data}

@api_router.delete("/admin/treatments/{treatment_id}")
async def delete_treatment(treatment_id: str, user: dict = Depends(get_current_user)):
    await db.treatments.delete_one({"id": treatment_id})
    return {"success": True}

# --- Admin Gallery Management ---

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024  # 5MB

@api_router.post("/admin/upload")
async def upload_image(request: Request, file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use JPG, PNG, WEBP, or GIF.")

    content = await file.read()
    if len(content) > MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="File too large. Max size is 5MB.")

    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = UPLOAD_DIR / filename
    with open(filepath, "wb") as f:
        f.write(content)

    full_url = str(request.base_url).rstrip("/") + f"/uploads/{filename}"
    return {"url": full_url}

def checked_gallery(payload: GalleryItemModel) -> dict:
    try:
        return validate_gallery_data(payload.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/admin/gallery")
async def add_gallery_item(payload: GalleryItemModel, user: dict = Depends(get_current_user)):
    data = checked_gallery(payload)
    await db.gallery.insert_one(data)
    data.pop("_id", None)
    return {"success": True, "item": data}

@api_router.put("/admin/gallery/{item_id}")
async def update_gallery_item(item_id: str, payload: GalleryItemModel, user: dict = Depends(get_current_user)):
    data = checked_gallery(payload)
    data["id"] = item_id
    await db.gallery.update_one({"id": item_id}, {"$set": data}, upsert=True)
    return {"success": True, "item": data}

@api_router.delete("/admin/gallery/{item_id}")
async def delete_gallery_item(item_id: str, user: dict = Depends(get_current_user)):
    await db.gallery.delete_one({"id": item_id})
    return {"success": True}

# --- Admin Testimonials Management ---

@api_router.post("/admin/testimonials")
async def add_testimonial(payload: TestimonialModel, user: dict = Depends(get_current_user)):
    data = payload.model_dump()
    await db.testimonials.insert_one(data)
    data.pop("_id", None)
    return {"success": True, "testimonial": data}

@api_router.put("/admin/testimonials/{testimonial_id}")
async def update_testimonial(testimonial_id: str, payload: TestimonialModel, user: dict = Depends(get_current_user)):
    data = payload.model_dump()
    data["id"] = testimonial_id
    await db.testimonials.update_one({"id": testimonial_id}, {"$set": data}, upsert=True)
    return {"success": True, "testimonial": data}

@api_router.delete("/admin/testimonials/{testimonial_id}")
async def delete_testimonial(testimonial_id: str, user: dict = Depends(get_current_user)):
    await db.testimonials.delete_one({"id": testimonial_id})
    return {"success": True}

# --- Admin Enquiries Inbox ---

@api_router.get("/admin/enquiries")
async def get_admin_enquiries(user: dict = Depends(get_current_user)):
    items = await db.enquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items

@api_router.patch("/admin/enquiries/{enquiry_id}/status")
async def update_enquiry_status(enquiry_id: str, payload: Dict[str, str], user: dict = Depends(get_current_user)):
    new_status = payload.get("status", "CONTACTED")
    await db.enquiries.update_one({"id": enquiry_id}, {"$set": {"status": new_status}})
    return {"success": True}

@api_router.delete("/admin/enquiries/{enquiry_id}")
async def delete_enquiry(enquiry_id: str, user: dict = Depends(get_current_user)):
    await db.enquiries.delete_one({"id": enquiry_id})
    return {"success": True}

# Include router
app.include_router(api_router)

# ----------------- Database Seeding on Startup -----------------

INITIAL_TREATMENTS = [
    {
        "id": "t-whitening",
        "slug": "teeth-whitening",
        "name": "Teeth Whitening",
        "category": "Cosmetic & Smile Enhancement",
        "short_description": "Professional in-clinic whitening for a noticeably brighter, stain-free smile.",
        "full_description": "Our professional teeth whitening treatments remove years of stains caused by coffee, tea, and everyday foods safely and comfortably with minimal sensitivity.",
        "image_url": "https://images.unsplash.com/photo-1674775372064-8c75d3f8c757?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHw0fHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Gentle on enamel", "Immediate visible results", "Personalized shade matching"],
        "faqs": [
            {"q": "How long does a whitening session take?", "a": "A standard in-clinic session typically takes 45 to 60 minutes."},
            {"q": "Will whitening damage my enamel?", "a": "No, clinical formulations used at the clinic protect enamel integrity under direct dental supervision."}
        ],
        "duration": "45 - 60 mins"
    },
    {
        "id": "t-root-canals",
        "slug": "root-canals",
        "name": "Root Canals",
        "category": "Restorative & General Dentistry",
        "short_description": "Gentle, precision endodontic care to relieve acute tooth pain and save your natural tooth.",
        "full_description": "Root canal therapy eliminates infection from an inflamed tooth nerve, stopping toothache and preventing tooth loss with modern, gentle techniques.",
        "image_url": "https://images.unsplash.com/photo-1667133295352-ef4c83620e8e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Pain relief focus", "Natural tooth preservation", "Modern rotary endodontics"],
        "faqs": [
            {"q": "Is a root canal painful?", "a": "With modern local anaesthetics and gentle techniques, the procedure is comfortable and relieves the source of pain."}
        ],
        "duration": "45 - 60 mins"
    },
    {
        "id": "t-cleaning",
        "slug": "teeth-cleaning",
        "name": "Teeth Cleaning & Polishing",
        "category": "Preventive & Diagnostic",
        "short_description": "Thorough ultrasonic scaling to remove plaque, calculus, and tartar for optimal gum health.",
        "full_description": "Routine dental cleaning prevents gingivitis, bad breath, and periodontal disease. Our dentist provides gentle, thorough ultrasonic hygiene sessions.",
        "image_url": "https://images.unsplash.com/photo-1606811971618-4486d14f3f99?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwxfHxkZW50YWwlMjBleGFtaW5hdGlvbiUyMHRlZXRoJTIwY2FyZSUyMG1vZGVybiUyMHRyZWF0bWVudHxlbnwwfHx8fDE3ODgxNzU3NDR8MA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Ultrasonic comfort technology", "Prevents gum disease", "Fresh breath rejuvenation"],
        "faqs": [
            {"q": "How often should I get my teeth cleaned?", "a": "Every 6 months is recommended for maintaining healthy teeth and gums."}
        ],
        "duration": "30 - 45 mins"
    },
    {
        "id": "t-aligners",
        "slug": "aligners",
        "name": "Clear Aligners",
        "category": "Orthodontics & Aligners",
        "short_description": "Discreet, removable transparent aligners to straighten your teeth comfortably without metal brackets.",
        "full_description": "Modern clear aligners provide a nearly invisible way to align crowded or spaced teeth with maximum lifestyle flexibility.",
        "image_url": "https://images.unsplash.com/photo-1777793636393-a0fec488f3fb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxjbGVhciUyMGFsaWduZXJzJTIwYnJhY2VzJTIwZGVudGFsJTIwc21pbGV8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Virtually invisible", "Easily removable for meals", "Digital progress monitoring"],
        "faqs": [
            {"q": "How many hours per day should I wear them?", "a": "For best outcomes, clear aligners should be worn 20 to 22 hours per day."}
        ],
        "duration": "30 mins consultation"
    },
    {
        "id": "t-smile-designing",
        "slug": "smile-designing",
        "name": "Smile Designing",
        "category": "Cosmetic & Smile Enhancement",
        "short_description": "Comprehensive aesthetic planning combining whitening, veneers, and contouring for harmonious smiles.",
        "full_description": "Customized smile makeover planning evaluating your facial symmetry, tooth proportions, and gumline for a natural, radiant aesthetic.",
        "image_url": "https://images.unsplash.com/photo-1681939282781-341ac4f61996?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwzfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Comprehensive aesthetic consultation", "Natural proportions", "Digital treatment previews"],
        "faqs": [
            {"q": "What procedures are included?", "a": "Smile designing is customized and can combine composite bonding, porcelain veneers, whitening, and contouring."}
        ],
        "duration": "45 mins"
    },
    {
        "id": "t-implants",
        "slug": "dental-implants",
        "name": "Dental Implants",
        "category": "Advanced & Surgical Care",
        "short_description": "Permanent titanium tooth replacements that look, feel, and function like natural teeth.",
        "full_description": "Dental implants provide stable, lifelong replacements for missing teeth, restoring complete biting power and jawbone health.",
        "image_url": "https://images.unsplash.com/photo-1667133295315-820bb6481730?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwxfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Permanent stability", "Prevents bone loss", "Natural chewing function"],
        "faqs": [
            {"q": "Who is eligible for dental implants?", "a": "Most adults with healthy gums and adequate bone density are candidates."}
        ],
        "duration": "60 mins"
    },
    {
        "id": "t-fillings",
        "slug": "fillings-sealants",
        "name": "Fillings & Sealants",
        "category": "Restorative & General Dentistry",
        "short_description": "Tooth-colored composite restorations to seamlessly repair cavities and protect grooves.",
        "full_description": "High-durability composite resins that match the exact shade of your tooth, stopping cavity progression.",
        "image_url": "https://images.unsplash.com/photo-1698749778813-ad5f2814e50f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwzfHxkZW50YWwlMjBleGFtaW5hdGlvbiUyMHRlZXRoJTIwY2FyZSUyMG1vZGVybiUyMHRyZWF0bWVudHxlbnwwfHx8fDE3ODgxNzU3NDR8MA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Tooth-colored aesthetics", "Minimally invasive", "Immediate curing"],
        "faqs": [{"q": "Can I eat right after?", "a": "Composite fillings are light-cured immediately, so you can eat as soon as the anaesthetic wears off."}],
        "duration": "30 - 45 mins"
    },
    {
        "id": "t-checkups",
        "slug": "dental-check-ups",
        "name": "Dental Check-ups & Consultation",
        "category": "Preventive & Diagnostic",
        "short_description": "Comprehensive oral health evaluation, early cavity detection, and consultation.",
        "full_description": "Detailed clinical check-up assessing teeth, gums, soft tissues, and jaw alignment with our dentist.",
        "image_url": "https://images.unsplash.com/photo-1762625570087-6d98fca29531?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjBkZW50YWwlMjBjbGluaWMlMjBpbnRlcmlvciUyMHJlY2VwdGlvbnxlbnwwfHx8fDE3ODgxNzU3NDN8MA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Early issue detection", "Personalized hygiene tips", "Comfortable environment"],
        "faqs": [{"q": "What happens during a check-up?", "a": "Visual exam, cavity screening, gum assessment, and an open discussion about your oral wellness goals."}],
        "duration": "30 mins"
    },
    {
        "id": "t-bonding",
        "slug": "bonding",
        "name": "Composite Bonding",
        "category": "Cosmetic & Smile Enhancement",
        "short_description": "Quick restoration of chipped, uneven, or spaced teeth with natural composite resin.",
        "full_description": "Direct composite bonding shapes and repairs minor cosmetic tooth imperfections in a single comfortable visit.",
        "image_url": "https://images.unsplash.com/photo-1674775372064-8c75d3f8c757?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHw0fHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Single visit procedure", "No enamel shaving", "Natural look"],
        "faqs": [{"q": "How long does bonding last?", "a": "Typically 4 to 8 years with proper oral hygiene and regular check-ups."}],
        "duration": "45 mins"
    },
    {
        "id": "t-dentures-bridges",
        "slug": "dentures-bridges",
        "name": "Dentures & Bridges",
        "category": "Restorative & General Dentistry",
        "short_description": "Fixed bridges and custom partial or full dentures to restore chewing and speaking ability.",
        "full_description": "High-precision prosthetic solutions designed for optimal fit, comfort, and natural aesthetic appearance.",
        "image_url": "https://images.unsplash.com/photo-1667133295352-ef4c83620e8e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Custom molded fit", "Durable materials", "Restores bite balance"],
        "faqs": [{"q": "What is the difference between a bridge and a denture?", "a": "A dental bridge is cemented permanently, whereas dentures can be removed for cleaning."}],
        "duration": "45 mins"
    },
    {
        "id": "t-emergency",
        "slug": "emergency-care",
        "name": "Emergency Dental Care",
        "category": "Restorative & General Dentistry",
        "short_description": "Immediate attention for severe toothache, broken teeth, dislodged crowns, or dental trauma.",
        "full_description": "Prompt assessment and pain management when unexpected dental emergencies strike.",
        "image_url": "https://images.unsplash.com/photo-1606811971618-4486d14f3f99?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwxfHxkZW50YWwlMjBleGFtaW5hdGlvbiUyMHRlZXRoJTIwY2FyZSUyMG1vZGVybiUyMHRyZWF0bWVudHxlbnwwfHx8fDE3ODgxNzU3NDR8MA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Priority triage", "Rapid pain relief", "Convenient clinic access"],
        "faqs": [{"q": "What should I do if a tooth gets knocked out?", "a": "Keep it in milk or saliva and reach the clinic immediately."}],
        "duration": "30 - 45 mins"
    },
    {
        "id": "t-extractions",
        "slug": "extractions",
        "name": "Tooth Extractions",
        "category": "Advanced & Surgical Care",
        "short_description": "Gentle removal of problematic or non-restorable teeth with post-procedure guidance.",
        "full_description": "Safe, atraumatic tooth extractions performed with gentle anaesthesia and step-by-step recovery guidance.",
        "image_url": "https://images.unsplash.com/photo-1667133295315-820bb6481730?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwxfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Gentle technique", "Clear post-op instructions", "Pain control protocol"],
        "faqs": [{"q": "How long is healing after an extraction?", "a": "Initial healing occurs in 3 to 7 days."}],
        "duration": "45 mins"
    },
    {
        "id": "t-laser",
        "slug": "laser-dentistry",
        "name": "Laser Dentistry",
        "category": "Advanced & Surgical Care",
        "short_description": "Modern laser procedures for precise gum contouring and comfortable soft tissue care.",
        "full_description": "Minimally invasive dental laser technology offering fast healing, minimal bleeding, and enhanced precision.",
        "image_url": "https://images.unsplash.com/photo-1667133295352-ef4c83620e8e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Minimally invasive", "Faster tissue healing", "Less post-op discomfort"],
        "faqs": [{"q": "Is laser treatment safe for gums?", "a": "Yes, dental lasers are proven and highly safe when performed by trained professionals."}],
        "duration": "30 - 45 mins"
    },
    {
        "id": "t-mouth-guards",
        "slug": "mouth-guards",
        "name": "Mouth Guards & Night Guards",
        "category": "Preventive & Diagnostic",
        "short_description": "Custom protective appliances for teeth grinding (bruxism) and sports protection.",
        "full_description": "Precision-fitted appliances to protect enamel against nocturnal grinding and athletic impacts.",
        "image_url": "https://images.unsplash.com/photo-1777793636393-a0fec488f3fb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxjbGVhciUyMGFsaWduZXJzJTIwYnJhY2VzJTIwZGVudGFsJTIwc21pbGV8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Custom anatomical fit", "Relieves jaw tension", "Durable medical polymers"],
        "faqs": [{"q": "How do I care for my night guard?", "a": "Rinse with cool water daily and store in its ventilated protective case."}],
        "duration": "30 mins"
    },
    {
        "id": "t-paediatric",
        "slug": "paediatric-dentistry",
        "name": "Paediatric Dentistry (Kids)",
        "category": "Paediatric (Kids) Dentistry",
        "short_description": "Warm, patient, and friendly dental care designed specifically for children and teenagers.",
        "full_description": "Gentle, non-intimidating visits that build healthy dental habits, prevent cavities with sealants, and monitor growing teeth.",
        "image_url": "https://images.unsplash.com/photo-1681939282781-341ac4f61996?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwzfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Child-friendly environment", "Preventive pit sealants", "Gentle habit building"],
        "faqs": [{"q": "When should a child have their first dental visit?", "a": "By their first birthday or when their first tooth emerges."}],
        "duration": "30 mins"
    },
    {
        "id": "t-teeth-reshaping",
        "slug": "teeth-reshaping",
        "name": "Teeth Reshaping (Odontoplasty)",
        "category": "Cosmetic & Smile Enhancement",
        "short_description": "Subtle contouring to smooth rough edges, slight overlaps, and irregular tooth lengths.",
        "full_description": "Minimally invasive enamel reshaping to harmonize uneven tooth margins and enhance natural smile symmetry.",
        "image_url": "https://images.unsplash.com/photo-1674775372064-8c75d3f8c757?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHw0fHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Painless quick adjustment", "Immediate balance", "No anaesthesia required"],
        "faqs": [{"q": "Does teeth reshaping hurt?", "a": "No, it only shapes the outermost enamel surface and is pain-free."}],
        "duration": "30 mins"
    },
    {
        "id": "t-veneers-crowns",
        "slug": "veneers-crowns",
        "name": "Veneers & Dental Crowns",
        "category": "Cosmetic & Smile Enhancement",
        "short_description": "Custom ceramic veneers and high-strength crowns to protect teeth and transform aesthetics.",
        "full_description": "High-grade porcelain veneers and crowns crafted to match your natural shade and provide long-lasting beauty and durability.",
        "image_url": "https://images.unsplash.com/photo-1667133295352-ef4c83620e8e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": True,
        "highlights": ["Natural translucency", "Stain resistant ceramic", "Restores structural strength"],
        "faqs": [{"q": "How long do porcelain veneers last?", "a": "With good hygiene and routine dental check-ups, veneers typically last 10-15+ years."}],
        "duration": "45 - 60 mins"
    },
    {
        "id": "t-xray",
        "slug": "dental-x-ray",
        "name": "Dental X-Ray & Diagnostics",
        "category": "Preventive & Diagnostic",
        "short_description": "Low-radiation digital radiography for accurate assessment beneath the surface.",
        "full_description": "Digital radiographic imaging for precise detection of hidden decay, bone levels, and root canal anatomy.",
        "image_url": "https://images.unsplash.com/photo-1667133295315-820bb6481730?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwxfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Minimal radiation", "Instant digital viewing", "Clear diagnostic accuracy"],
        "faqs": [{"q": "Is digital dental X-ray safe?", "a": "Yes, digital dental X-rays use up to 80-90% less radiation than conventional film X-rays."}],
        "duration": "15 - 20 mins"
    },
    {
        "id": "t-braces",
        "slug": "braces",
        "name": "Orthodontic Braces",
        "category": "Orthodontics & Aligners",
        "short_description": "Traditional and ceramic bracket systems for comprehensive teeth alignment.",
        "full_description": "Proven orthodontic correction for complex bite misalignments, crowded teeth, and jaw arch development.",
        "image_url": "https://images.unsplash.com/photo-1777793636393-a0fec488f3fb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxjbGVhciUyMGFsaWduZXJzJTIwYnJhY2VzJTIwZGVudGFsJTIwc21pbGV8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Reliable bite correction", "Ceramic aesthetic options", "All age groups"],
        "faqs": [{"q": "How long does treatment take?", "a": "Typically 12 to 24 months depending on individual misalignment severity."}],
        "duration": "45 mins"
    },
    {
        "id": "t-oral-surgery",
        "slug": "oral-surgery",
        "name": "Minor Oral Surgery",
        "category": "Advanced & Surgical Care",
        "short_description": "Impacted wisdom teeth management and localized surgical dental treatments.",
        "full_description": "Comfort-focused surgical extractions and minor tissue corrections carried out with careful local anaesthesia.",
        "image_url": "https://images.unsplash.com/photo-1606811971618-4486d14f3f99?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwxfHxkZW50YWwlMjBleGFtaW5hdGlvbiUyMHRlZXRoJTIwY2FyZSUyMG1vZGVybiUyMHRyZWF0bWVudHxlbnwwfHx8fDE3ODgxNzU3NDR8MA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Precision extraction", "Comfort protocol", "Comprehensive recovery follow-up"],
        "faqs": [{"q": "When is wisdom tooth extraction needed?", "a": "When they are impacted, causing pain, cyst formation, or crowding adjacent teeth."}],
        "duration": "45 - 60 mins"
    },
    {
        "id": "t-cosmetic-procedures",
        "slug": "cosmetic-procedures",
        "name": "Cosmetic Dental Procedures",
        "category": "Cosmetic & Smile Enhancement",
        "short_description": "Custom aesthetic enhancements to boost your confidence and smile harmony.",
        "full_description": "Tailored cosmetic dental solutions including diastema closure, enamel contouring, and aesthetic reshaping.",
        "image_url": "https://images.unsplash.com/photo-1681939282781-341ac4f61996?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwzfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Personalized aesthetic design", "Natural smile enhancement", "Conservative approach"],
        "faqs": [{"q": "How do I know which cosmetic treatment is right for me?", "a": "A comprehensive consultation with our dentist evaluates your unique dental structure and aesthetic goals."}],
        "duration": "45 mins"
    },
    {
        "id": "t-online-booking",
        "slug": "online-dentist-booking",
        "name": "Online Consultation & Appointment",
        "category": "Preventive & Diagnostic",
        "short_description": "Seamless digital booking to reserve your clinic visit or initial consultation.",
        "full_description": "Convenient scheduling system enabling patients to book their appointment directly.",
        "image_url": "https://images.unsplash.com/photo-1762625570087-6d98fca29531?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjBkZW50YWwlMjBjbGluaWMlMjBpbnRlcmlvciUyMHJlY2VwdGlvbnxlbnwwfHx8fDE3ODgxNzU3NDN8MA&ixlib=rb-4.1.0&q=85",
        "is_featured": False,
        "highlights": ["Instant slot selection", "Zero waiting hassles", "Confirmed time slot request"],
        "faqs": [{"q": "How soon will I hear back after booking?", "a": "The clinic reviews and confirms appointment requests promptly during operational hours."}],
        "duration": "30 mins"
    }
]

INITIAL_GALLERY = [
    {
        "id": "gal-1",
        "title": "Welcome Lounge & Reception",
        "category": "Clinic Interior",
        "image_url": "https://images.unsplash.com/photo-1762625570087-6d98fca29531?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHw0fHxtb2Rlcm4lMjBkZW50YWwlMjBjbGluaWMlMjBpbnRlcmlvciUyMHJlY2VwdGlvbnxlbnwwfHx8fDE3ODgxNzU3NDN8MA&ixlib=rb-4.1.0&q=85",
        "description": "Comfortable, serene waiting lounge designed to put patients at ease.",
        "order": 1
    },
    {
        "id": "gal-2",
        "title": "Modern Dental Operatory Suite",
        "category": "Treatment Suites",
        "image_url": "https://images.unsplash.com/photo-1667133295315-820bb6481730?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwxfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "description": "Ergonomic treatment suite equipped with modern dental instruments and sterilization protocols.",
        "order": 2
    },
    {
        "id": "gal-3",
        "title": "Gentle Examination & Consultation",
        "category": "Consultation",
        "image_url": "https://images.unsplash.com/photo-1667133295352-ef4c83620e8e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxmZW1hbGUlMjBkZW50aXN0JTIwc21pbGUlMjBjb25zdWx0YXRpb24lMjBjbGluaWN8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "description": "Dedicated consultation focused on patient comfort, attentive listening, and transparent treatment planning.",
        "order": 3
    },
    {
        "id": "gal-4",
        "title": "Sterile Diagnostic Setup",
        "category": "Treatment Suites",
        "image_url": "https://images.unsplash.com/photo-1698749778813-ad5f2814e50f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwzfHxkZW50YWwlMjBleGFtaW5hdGlvbiUyMHRlZXRoJTIwY2FyZSUyMG1vZGVybiUyMHRyZWF0bWVudHxlbnwwfHx8fDE3ODgxNzU3NDR8MA&ixlib=rb-4.1.0&q=85",
        "description": "High-grade sterilization and modern diagnostic equipment maintaining the highest hygiene standards.",
        "order": 4
    },
    {
        "id": "gal-5",
        "title": "Clear Aligners & Orthodontic Care",
        "category": "Consultation",
        "image_url": "https://images.unsplash.com/photo-1777793636393-a0fec488f3fb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxjbGVhciUyMGFsaWduZXJzJTIwYnJhY2VzJTIwZGVudGFsJTIwc21pbGV8ZW58MHx8fHwxNzg4MTc1NzQzfDA&ixlib=rb-4.1.0&q=85",
        "description": "Modern orthodontic solutions providing comfortable smile transformations.",
        "order": 5
    },
    {
        "id": "gal-6",
        "title": "Warm & Calming Clinic Environment",
        "category": "Clinic Interior",
        "image_url": "https://images.unsplash.com/photo-1505410603994-c3ac6269711f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHwzfHxtb2Rlcm4lMjBkZW50YWwlMjBjbGluaWMlMjBpbnRlcmlvciUyMHJlY2VwdGlvbnxlbnwwfHx8fDE3ODgxNzU3NDN8MA&ixlib=rb-4.1.0&q=85",
        "description": "Inviting architectural elements and natural tones creating a reassuring ambiance.",
        "order": 6
    }
]

# Sample placeholder testimonials — replace via Admin CMS with real reviews for your clinic
INITIAL_TESTIMONIALS = [
    {
        "id": "rev-1",
        "author_name": "Sample Patient A",
        "rating": 5,
        "review_text": "The dentist was extremely gentle and patient. I had severe tooth pain and was anxious about getting a root canal, but every step was explained clearly and the procedure was completely comfortable and pain-free. The clinic is very clean and welcoming.",
        "treatment_tag": "Root Canal Treatment",
        "source": "Sample Review (Replace via Admin CMS)",
        "is_verified": True,
        "display": True,
        "date": "Sample Patient"
    },
    {
        "id": "rev-2",
        "author_name": "Sample Patient B",
        "rating": 5,
        "review_text": "Visited the clinic for teeth cleaning and fillings. The dentist takes genuine care, does not recommend unnecessary treatments, and explains oral hygiene very clearly. Very reasonable and transparent.",
        "treatment_tag": "Teeth Cleaning & Fillings",
        "source": "Sample Review (Replace via Admin CMS)",
        "is_verified": True,
        "display": True,
        "date": "Sample Patient"
    },
    {
        "id": "rev-3",
        "author_name": "Sample Patient C",
        "rating": 5,
        "review_text": "Excellent dental clinic. The atmosphere is very calm and modern. The dentist makes you feel completely relaxed right from the first consultation. Highly recommend for any dental problems.",
        "treatment_tag": "Dental Check-up & Care",
        "source": "Sample Review (Replace via Admin CMS)",
        "is_verified": True,
        "display": True,
        "date": "Sample Patient"
    },
    {
        "id": "rev-4",
        "author_name": "Sample Patient D",
        "rating": 5,
        "review_text": "Got treatment for severe sensitivity and tooth pain. The dentist's gentle approach made a world of difference. The clinic adheres to very high hygiene standards.",
        "treatment_tag": "Tooth Pain Relief",
        "source": "Sample Review (Replace via Admin CMS)",
        "is_verified": True,
        "display": True,
        "date": "Sample Patient"
    }
]

@app.on_event("startup")
async def startup_db_init():
    logger.info("Initializing database and seeding default data...")
    
    # 1. Seed Admin User
    existing_admin = await db.users.find_one({"email": ADMIN_EMAIL})
    hashed_pwd = hash_password(ADMIN_PASSWORD)
    if not existing_admin:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL,
            "password_hash": hashed_pwd,
            "name": "Clinic Administrator",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user created: {ADMIN_EMAIL}")
    else:
        # Update hash if needed
        if not verify_password(ADMIN_PASSWORD, existing_admin.get("password_hash", "")):
            await db.users.update_one({"email": ADMIN_EMAIL}, {"$set": {"password_hash": hashed_pwd}})
            logger.info("Admin password hash updated from environment")
            
    # 2. Seed Clinic Info
    existing_info = await db.clinic_info.find_one({})
    if not existing_info:
        await db.clinic_info.insert_one(ClinicInfo().model_dump())
        logger.info("Default clinic info seeded")
        
    # 3. Seed Schedule Settings
    existing_schedule = await db.schedule_settings.find_one({})
    if not existing_schedule:
        await db.schedule_settings.insert_one(ScheduleSettings().model_dump())
        logger.info("Default schedule settings seeded")
        
    # 4. Seed Treatments if empty
    treatments_count = await db.treatments.count_documents({})
    if treatments_count == 0:
        await db.treatments.insert_many(INITIAL_TREATMENTS)
        logger.info(f"Seeded {len(INITIAL_TREATMENTS)} verified treatments")
        
    # 5. Seed Gallery if empty
    gallery_count = await db.gallery.count_documents({})
    if gallery_count == 0:
        await db.gallery.insert_many(INITIAL_GALLERY)
        logger.info(f"Seeded {len(INITIAL_GALLERY)} gallery items")
        
    # 6. Seed Testimonials if empty
    testimonials_count = await db.testimonials.count_documents({})
    if testimonials_count == 0:
        await db.testimonials.insert_many(INITIAL_TESTIMONIALS)
        logger.info(f"Seeded {len(INITIAL_TESTIMONIALS)} verified testimonials")
        
    # 7. Create indexes
    await db.users.create_index("email", unique=True)
    await db.appointments.create_index("reference_id", unique=True)
    await db.appointments.create_index(
        [("appointment_date", 1), ("appointment_time", 1)],
        unique=True,
        partialFilterExpression={"is_active": True}
    )
    await db.treatments.create_index("slug", unique=True)
    logger.info("Database initialized successfully.")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
