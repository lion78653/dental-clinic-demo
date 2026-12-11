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