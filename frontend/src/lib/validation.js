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

// ---------- Clinic information rules (same wording as backend/validators.py) ----------
const clinicText = (label, v, min, max, { noBrackets = false, multiline = false } = {}) => {
  const raw = String(v || '');
  const s = multiline ? raw.replace(/[ \t]+/g, ' ').trim() : raw.replace(/\s+/g, ' ').trim();
  if (s.length < min) return `${label} must be at least ${min} characters.`;
  if (s.length > max) return `${label} is too long (maximum ${max} characters).`;
  if (/[<>]/.test(s)) return `${label} cannot contain the characters < or >.`;
  if (noBrackets && /[[\]]/.test(s)) {
    return `${label} still has placeholder text in [square brackets]. Please replace it with the real value.`;
  }
  return '';
};

export const validateClinicName = (v) => clinicText('Clinic name', v, 2, 60, { noBrackets: true });
export const validateDoctorName = (v) => clinicText('Doctor name', v, 2, 60, { noBrackets: true });
export const validateDoctorTitle = (v) => clinicText('Doctor title', v, 2, 50);
export const validateCategory = (v) => clinicText('Category', v, 2, 40);
export const validateArea = (v) => clinicText('Area / City', v, 2, 60, { noBrackets: true });
export const validateAddress = (v) => clinicText('Address', v, 10, 250, { noBrackets: true });
export const validateBio = (v) => clinicText('Doctor bio', v, 10, 600, { multiline: true });

// Clinic phone: 10 digits, any starting digit (it may be a landline)
export const validateClinicPhone = (digits) => {
  if (!digits) return 'Please enter the clinic phone number.';
  if (digits.length !== 10) return 'Phone number must contain exactly 10 digits.';
  return '';
};

// WhatsApp: a mobile, 10 digits starting 6-9
export const validateWhatsappStart = (digits) =>
  digits && !'6789'.includes(digits[0]) ? 'WhatsApp number must be a mobile number starting with 6, 7, 8 or 9.' : '';

export const validateWhatsapp = (digits) => {
  if (!digits) return 'Please enter the WhatsApp number.';
  const start = validateWhatsappStart(digits);
  if (start) return start;
  if (digits.length !== 10) return 'WhatsApp number must contain exactly 10 digits.';
  return '';
};

export const validateMapsLink = (v) => {
  const s = String(v || '').trim();
  if (!s) return 'Maps link is required.';
  if (s.length > 500) return 'Maps link is too long (maximum 500 characters).';
  let u;
  try { u = new URL(s); } catch { return 'Maps link must start with https://'; }
  if (u.protocol !== 'https:') return 'Maps link must start with https://';
  const host = u.hostname.toLowerCase();
  const ok =
    host === 'maps.google.com' ||
    ((host === 'www.google.com' || host === 'google.com') && u.pathname.startsWith('/maps')) ||
    host === 'maps.app.goo.gl' || host === 'g.page' ||
    (host === 'goo.gl' && u.pathname.startsWith('/maps'));
  return ok ? '' : 'Maps link must be a Google Maps address (for example https://maps.app.goo.gl/… or https://www.google.com/maps/…).';
};

// If the whole <iframe ...> block from Google is pasted, keep just the link inside src="..."
export const extractEmbedSrc = (v) => {
  const raw = String(v || '').trim();
  const m = /src\s*=\s*["']([^"']+)["']/i.exec(raw);
  return m ? m[1].replace(/&amp;/g, '&').trim() : raw;
};

export const validateMapEmbed = (v) => {
  const msg = 'Map embed must be a Google Maps embed address (https://www.google.com/maps/embed?…). In Google Maps choose Share → Embed a map → Copy HTML and paste it here.';
  const s = extractEmbedSrc(v);
  if (!s) return 'Map embed is required.';
  if (s.length > 1000) return 'Map embed link is too long.';
  let u;
  try { u = new URL(s); } catch { return msg; }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== 'https:' || (host !== 'www.google.com' && host !== 'google.com') || !u.pathname.startsWith('/maps/embed')) {
    return msg;
  }
  return '';
};

// ---------- Treatment rules (same wording as backend/validators.py) ----------
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const validateTreatmentForm = (t, { editing, file, slugTaken }) => {
  const e = { highlights: [], faqs: [] };

  e.name = clinicText('Treatment name', t.name, 3, 60);

  const slug = String(t.slug || '');
  if (!slug) e.slug = 'Please enter the web address (slug).';
  else if (slug.length < 3 || slug.length > 50 || !SLUG_PATTERN.test(slug)) {
    e.slug = 'Web address must be 3 to 50 characters: lowercase letters, numbers and single hyphens, with no hyphen at either end.';
  } else if (slugTaken) e.slug = 'This web address is already used by another treatment. Please choose a different one.';
  else e.slug = '';

  const cat = String(t.category || '').replace(/\s+/g, ' ').trim();
  e.category = cat ? clinicText('Category', cat, 3, 40) : 'Please choose a category.';
  e.duration = String(t.duration || '').length > 40 ? 'Duration text is too long (maximum 40 characters).' : '';

  if (file) {
    if (!PHOTO_TYPES.includes(file.type)) e.photo = 'Photo must be a JPG, PNG, WEBP or GIF image.';
    else if (file.size > 5 * 1024 * 1024) e.photo = 'Photo is too large (maximum 5 MB).';
    else e.photo = '';
  } else {
    e.photo = editing ? '' : 'Please choose a treatment photo to upload.';
  }

  e.short = clinicText('Short description', t.short_description, 10, 160);
  e.full = clinicText('Full description', t.full_description, 20, 500, { multiline: true });

  // A single empty row is simply ignored; an empty row among others is an error, so it can be removed
  const hRows = t.highlights || [];
  hRows.forEach((h, i) => {
    const s = String(h || '').trim();
    if (!s) e.highlights[i] = hRows.length > 1 ? 'This highlight is empty. Please type it, or remove the row.' : '';
    else e.highlights[i] = clinicText('Highlight', s, 2, 60);
  });
  e.highlightsTotal = hRows.length > 8 ? 'You can add up to 8 highlights.' : '';

  const fRows = t.faqs || [];
  fRows.forEach((f, i) => {
    const q = String((f && f.q) || '').trim();
    const a = String((f && f.a) || '').trim();
    const row = { q: '', a: '' };
    if (!q && !a) {
      if (fRows.length > 1) row.q = 'This FAQ is empty. Please fill it in, or remove it.';
    } else {
      row.q = q ? clinicText('Question', q, 5, 120) : 'Please enter the question.';
      row.a = a ? clinicText('Answer', a, 5, 400, { multiline: true }) : 'Please enter the answer.';
    }
    e.faqs[i] = row;
  });
  e.faqsTotal = fRows.length > 8 ? 'You can add up to 8 FAQs.' : '';

  e.sectionErrors = {
    basics: !!(e.name || e.slug || e.category || e.duration || e.photo),
    descriptions: !!(e.short || e.full),
    highlights: e.highlights.some(Boolean) || !!e.highlightsTotal,
    faqs: e.faqs.some((r) => r && (r.q || r.a)) || !!e.faqsTotal,
  };
  e.firstSection = ['basics', 'descriptions', 'highlights', 'faqs'].find((k) => e.sectionErrors[k]) || '';
  e.hasErrors = !!e.firstSection;
  return e;
};

// ---------- Gallery rules (same wording as backend/validators.py) ----------
export const GALLERY_CATEGORIES = ['Clinic Interior', 'Treatment Suites', 'Consultation', 'Technology'];

export const validateGalleryForm = (g, { editing, file }) => {
  const e = {};
  e.title = clinicText('Photo title', g.title, 3, 60);
  e.category = GALLERY_CATEGORIES.includes(g.category) ? '' : 'Please choose a category.';
  e.description = clinicText('Description', g.description, 0, 160);

  const ord = String(g.order ?? '').trim();
  e.order = /^\d{1,3}$/.test(ord) ? '' : 'Order must be a whole number from 0 to 999.';

  if (file) {
    if (!PHOTO_TYPES.includes(file.type)) e.photo = 'Photo must be a JPG, PNG, WEBP or GIF image.';
    else if (file.size > 5 * 1024 * 1024) e.photo = 'Photo is too large (maximum 5 MB).';
    else e.photo = '';
  } else {
    e.photo = editing ? '' : 'Please choose a photo to upload.';
  }

  e.hasErrors = !!(e.title || e.category || e.description || e.order || e.photo);
  return e;
};