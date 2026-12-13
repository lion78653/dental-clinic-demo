// One place for every browser-side form rule.
// Keep the wording identical to backend/validators.py.

const EMAIL_PATTERN = /^[^@\s]+@([^@\s.]+\.)+[^@\s.]{2,}$/;
const NAME_ALLOWED = /^[\p{L}\p{M} .'’-]+$/u;

export const LIMITS = { name: 100, email: 254, message: 300, notes: 150 };

// Used when a phone number is pasted: "+91 98765 43210" or "098765 43210" -> "9876543210"
export const cleanPastedPhone = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
};

export const validateName = (v) => {
  const s = String(v || '').replace(/\s+/g, ' ').trim();
  if (!s) return 'Please enter your name.';
  if (s.length < 2) return 'Please enter your full name (at least 2 letters).';
  if (s.length > LIMITS.name) return 'Name is too long (maximum 100 characters).';
  if (!/\p{L}/u.test(s)) return 'Please enter your full name using letters.';
  if (!NAME_ALLOWED.test(s)) return "Name can only contain letters, spaces and . ' -";
  return '';
};

// Expects digits only (the box already strips everything else)
// Checked from the very first digit, while the visitor is still typing
export const validateMobileStart = (digits) =>
  digits && !'6789'.includes(digits[0])
    ? 'Mobile numbers start with 6, 7, 8 or 9. Please check the number.'
    : '';

export const validateMobile = (digits) => {
  if (!digits) return 'Please enter your mobile number.';
  const startError = validateMobileStart(digits);
  if (startError) return startError;
  if (digits.length !== 10) return 'Please enter all 10 digits of your mobile number.';
  return '';
};

export const validateEmail = (v, required = false) => {
  const s = String(v || '').trim();
  if (!s) return required ? 'Please enter your email address.' : '';
  if (s.length > LIMITS.email) return 'Email is too long.';
  if (!EMAIL_PATTERN.test(s)) return 'Please enter a valid email address.';
  return '';
};

export const validateMessage = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Please write your question.';
  if (s.length > LIMITS.message) return `Message is too long (maximum ${LIMITS.message} characters).`;
  return '';
};

export const validateNotes = (v) =>
  String(v || '').length > LIMITS.notes ? `Notes are too long (maximum ${LIMITS.notes} characters).` : '';

// Reference IDs from the server look like TR-K7M2QX9PA4 (TR- plus 10 characters, no I, L, O, 0 or 1)
const REF_PATTERN = /^TR-[A-Z0-9]{10}$/; // shape only; the server decides whether the code exists
export const validateReference = (v) => {
  const s = String(v || '').trim().toUpperCase();
  if (!s) return 'Please enter your Reference ID.';
  if (!REF_PATTERN.test(s)) return 'Reference IDs look like TR-K7M2QX9PA4 (TR- and 10 letters or numbers).';
  return '';
};

// ---------- Clinic schedule rules (same wording as backend/validators.py) ----------
const clockToMinutes = (t) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(t || '').trim());
  if (!m) return null;
  const h = (parseInt(m[1], 10) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return h * 60 + parseInt(m[2], 10);
};

// Returns messages keyed by where the red line belongs: days, closing, duration, breakTime
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Builds per-day hours from the older single schedule when the server has none yet
export const withDayHours = (s) => {
  if (!s) return s;
  if (s.day_hours && Object.keys(s.day_hours).length) return s;
  const dh = {};
  (s.working_days || []).forEach((d) => {
    dh[d] = {
      opening_time: s.opening_time || '10:00 AM',
      closing_time: s.closing_time || '08:00 PM',
      break_periods: (s.break_periods || []).map((b) => ({ ...b })),
    };
  });
  return { ...s, day_hours: dh };
};

// Returns { days, duration, perDay: { Monday: { closing, breakTime } } }
export const validateScheduleForm = (s) => {
  const errors = { perDay: {} };
  if (!s) return errors;
  const dh = s.day_hours || {};
  const openDays = DAY_NAMES.filter((d) => dh[d]);
  if (!openDays.length) errors.days = 'Please choose at least one working day.';

  const dur = Number(s.slot_duration_minutes);
  if (!Number.isInteger(dur) || dur < 15 || dur > 180) {
    errors.duration = 'Slot length must be between 15 and 180 minutes.';
  }

  openDays.forEach((day) => {
    const h = dh[day];
    const e = {};
    const open = clockToMinutes(h.opening_time);
    const close = clockToMinutes(h.closing_time);
    if (open !== null && close !== null) {
      if (close <= open) e.closing = 'Closing time must be later than opening time.';
      else if (Number.isInteger(dur) && open + dur > close) {
        e.closing = 'The working day is too short for one slot of that length.';
      }
    }
    const bp = (h.break_periods || [])[0];
    if (bp) {
      const bs = clockToMinutes(bp.start);
      const be = clockToMinutes(bp.end);
      if (bs !== null && be !== null && bs !== be) {
        if (be < bs) e.breakTime = 'A break must start before it ends.';
        else if (open !== null && close !== null && (bs < open || be > close)) {
          e.breakTime = 'Break times must be within opening hours.';
        }
      }
    }
    if (Object.keys(e).length) errors.perDay[day] = e;
  });
  return errors;
};

export const scheduleHasErrors = (e) =>
  !!e.days || !!e.duration || Object.keys(e.perDay || {}).length > 0;

// True when every open day has identical hours and break
export const allDaysSame = (dh) => {
  const days = DAY_NAMES.filter((d) => dh && dh[d]);
  if (days.length <= 1) return true;
  const key = (h) =>
    JSON.stringify([h.opening_time, h.closing_time, (h.break_periods || []).map((b) => [b.start, b.end])]);
  const first = key(dh[days[0]]);
  return days.every((d) => key(dh[d]) === first);
};

// One-line summary shown on a collapsed day bar
export const summarizeDay = (h) => {
  if (!h) return 'Closed';
  const bp = (h.break_periods || [])[0];
  return `${h.opening_time} to ${h.closing_time}${bp ? `, break ${bp.start} to ${bp.end}` : ''}`;
};