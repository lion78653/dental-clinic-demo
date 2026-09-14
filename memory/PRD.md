# Product Requirements Document (PRD)
## Generic Dental Clinic — Reusable Dental Practice & Appointment Management Template

### 1. Executive Summary
A reusable, high-end digital practice home and real-time appointment booking template for any dental clinic. All clinic-specific details (name, doctor, address, phone, socials) are placeholders in `frontend/src/config/clinicConfig.js` and `backend/server.py`, meant to be swapped per deployment, in a warm ivory/sandstone palette with muted sage green accents and deep slate typography.

---

### 2. Placeholder Clinic Information
- **Clinic Name:** Your Dental Clinic
- **Doctor:** Dr. [Doctor Name] (Owner & Head Dentist)
- **Category:** Dental Clinic
- **Address:** [Clinic Address Line, Area, City, State PIN, Country]
- **Phone:** +00 00000 00000
- **Google Rating:** 5.0 / 5 (placeholder, editable via admin CMS)
- **Instagram:** @yourclinic
- **LinkedIn:** [Doctor Name] - Dentist

> All values above live in `frontend/src/config/clinicConfig.js` and `backend/server.py` (`ClinicInfo` class) — edit both to rebrand for a real clinic.

---

### 3. Architecture & Implemented Tasks
- **Backend:** FastAPI with MongoDB (`tooth_room_db`), JWT Authentication, bcrypt password hashing.
- **Frontend:** React 19 + Tailwind CSS + Lucide Icons + Radix UI + Responsive Mobile Sticky Bar.
- **Appointment Engine:** Real-time slot generator respecting clinic operating days, working hours, break periods, blocked dates, and active appointments with double-booking prevention.
- **Public Website:**
  - `Home (/)`: Hero with direct booking CTA, Google 5.0 trust badge, intro to the doctor, featured treatment cards, real patient quotes, clinic preview, interactive Google Maps card, appointment CTA banner.
  - `About (/about)`: Practice philosophy, gentle technique standards, hygiene & autoclave sterilization.
  - `Treatments Directory (/treatments)`: Searchable & category-filtered directory of all 22+ verified services.
  - `Treatment Detail Pages (/treatments/:slug)`: Procedure overview, clinical benefits, FAQs, and instant booking CTA with preselected treatment.
  - `Doctor Profile (/dentist-profile)`: Dedicated profile with Instagram/LinkedIn links and genuine patient feedback.
  - `Gallery (/gallery)`: Filterable image gallery with modal lightbox.
  - `Testimonials (/testimonials)`: 5.0 Google Reviews showcase.
  - `Book Appointment (/book-appointment)`: 4-step interactive booking wizard + Reference ID Status Lookup.
  - `Contact (/contact)`: Address, phone, WhatsApp direct, Google Map embed, and working contact enquiry form.
  - `Sticky Mobile Action Bar`: Call Now, WhatsApp, and Book Appointment.
- **Admin Control Center (`/admin/dashboard` & `/admin/login`):**
  - Secure JWT authentication with demo pre-fill helper.
  - Overview Dashboard stats (Pending, Confirmed, Completed, Cancelled, Enquiries).
  - Appointment Manager with status triage (Confirm, Reschedule, Complete, Cancel, Notes, Delete).
  - Schedule & Slot Configurator (Operating days, opening/closing hours, slot duration, break times).
  - Clinic Content CMS (Name, Doctor bio, Phone, WhatsApp, Address).
  - Treatments CMS, Gallery Manager, Testimonials Manager, and Contact Enquiries Inbox.

---

### 4. Default Test Credentials
- **Admin Email:** `admin@yourclinic.com`
- **Admin Password:** `Admin@Clinic2026!`
- **Role:** `admin`

> Override via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env` per deployment.

---

### 5. Prioritized Backlog & Next Action Items
- **P0:** Automated SMS/WhatsApp notification triggers upon clinic confirmation.
- **P1:** Multi-doctor calendar assignment for visiting specialists (e.g. Maxillofacial Surgeon, Orthodontist).
- **P2:** Patient digital intake form attachment upload for prior X-rays.
