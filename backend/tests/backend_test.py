import os
from datetime import date, timedelta
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")


def working_date():
    d = date.today() + timedelta(days=1)
    while d.strftime("%A") == "Sunday":
        d += timedelta(days=1)
    return d.isoformat()


def test_public_catalog_and_schedule():
    assert BASE_URL
    s = requests.Session()
    info = s.get(f"{BASE_URL}/api/clinic-info"); assert info.status_code == 200
    assert "phone" in info.json()
    treatments = s.get(f"{BASE_URL}/api/treatments"); assert treatments.status_code == 200
    assert len(treatments.json()) >= 22
    detail = s.get(f"{BASE_URL}/api/treatments/root-canals"); assert detail.status_code == 200
    assert detail.json()["slug"] == "root-canals"
    slots = s.get(f"{BASE_URL}/api/appointments/available-slots", params={"date": working_date()})
    assert slots.status_code == 200 and isinstance(slots.json()["slots"], list)


def test_auth_cookie_and_protected_routes():
    s = requests.Session()
    unauth = s.get(f"{BASE_URL}/api/admin/dashboard-stats")
    assert unauth.status_code == 401
    login = s.post(f"{BASE_URL}/api/auth/login", json={"email": os.environ.get("ADMIN_EMAIL", "admin@yourclinic.com"), "password": os.environ.get("ADMIN_PASSWORD", "Admin@Clinic2026!")})
    assert login.status_code == 200
    assert login.json()["user"]["role"] == "admin"
    assert "access_token" in s.cookies
    assert s.get(f"{BASE_URL}/api/auth/me").status_code == 200
    assert s.get(f"{BASE_URL}/api/admin/schedule").status_code == 200


def test_booking_lookup_and_double_booking_prevention():
    s = requests.Session()
    d = working_date()
    slots = s.get(f"{BASE_URL}/api/appointments/available-slots", params={"date": d}).json()["slots"]
    available = next(x["time"] for x in slots if x["available"])
    payload = {"patient_name": "TEST Regression Patient", "phone": "9999999999", "email": "test-regression@example.com", "treatment": "Root Canals", "appointment_date": d, "appointment_time": available}
    first = s.post(f"{BASE_URL}/api/appointments", json=payload)
    assert first.status_code == 200
    ref = first.json()["reference_id"]
    assert first.json()["appointment"]["status"] == "PENDING"
    assert s.get(f"{BASE_URL}/api/appointments/lookup/{ref.lower()}").json()["reference_id"] == ref
    second = s.post(f"{BASE_URL}/api/appointments", json=payload)
    assert second.status_code == 409
    # Cleanup the test appointment through the protected API.
    login = s.post(f"{BASE_URL}/api/auth/login", json={"email": os.environ.get("ADMIN_EMAIL", "admin@yourclinic.com"), "password": os.environ.get("ADMIN_PASSWORD", "Admin@Clinic2026!")})
    assert login.status_code == 200
    apps = s.get(f"{BASE_URL}/api/admin/appointments", params={"search": "TEST Regression Patient"}).json()
    for app in apps:
        s.delete(f"{BASE_URL}/api/admin/appointments/{app['id']}")


def test_enquiry_submission():
    response = requests.post(f"{BASE_URL}/api/enquiries", json={"name": "TEST Enquiry", "phone": "9999999999", "email": "", "message": "TEST enquiry message"})
    assert response.status_code == 200
    assert response.json()["success"] is True