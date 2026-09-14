/**
 * ---------------------------------------------------------------------------
 * Centralised Clinic Placeholder Configuration
 * ---------------------------------------------------------------------------
 * This file is the SINGLE SOURCE OF TRUTH for every clinic-specific text
 * value used in the public website (fallback layer). At runtime the app
 * fetches the actual clinic profile from the backend `/api/clinic-info`
 * endpoint (which the admin can edit through the CMS tab). If the backend
 * has not been seeded yet, these placeholders are what the site renders.
 *
 * Replace only the values in this file (and the equivalent defaults in
 * backend/server.py -> class ClinicInfo) to rebrand the website for any
 * dental practice. No layout / design / colours / fonts / images need to
 * change.
 * ---------------------------------------------------------------------------
 */

export const CLINIC_CONFIG = {
  // Brand
  name: "Your Dental Clinic",
  short_name: "Your Clinic",
  tagline: "Modern, gentle dental care for the whole family",
  category: "Dental Clinic",

  // Doctor
  doctor_name: "Dr. [Doctor Name]",
  doctor_title: "Owner & Head Dentist",
  doctor_bio:
    "Our practice is led by a dedicated dentist committed to gentle, modern, patient-focused care in a warm and welcoming environment.",

  // Location
  address:
    "[Clinic Address Line, Area, City, State PIN, Country]",
  area: "[Area, City]",
  city: "[City]",

  // Contact
  phone: "+00 00000 00000",
  phone_tel: "0000000000", // used inside href="tel:"
  whatsapp: "910000000000", // country-code prefixed digits only
  email: "info@yourclinic.com",

  // Google Presence
  rating: 5.0,
  review_count: 0,
  google_maps_url: "https://maps.google.com/?q=Your+Dental+Clinic",
  google_maps_search: "https://www.google.com/maps/search/?api=1&query=Your+Dental+Clinic",
  google_maps_embed:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3784.4!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sYour%20Dental%20Clinic!5e0!3m2!1sen!2sus!4v1710000000000!5m2!1sen!2sus",

  // Social
  instagram: "@yourclinic",
  instagram_url: "https://instagram.com/",
  linkedin: "[Doctor Name] - Dentist",
  linkedin_url: "https://www.linkedin.com/",

  // Hours (demo defaults; editable via admin schedule)
  hours_summary: "Mon – Sat: 10:00 AM – 08:00 PM",

  // Hero copy
  hero_headline: "Gentle, Modern Dental Care Tailored To Your Smile",
  hero_subheadline:
    "Experience compassionate, high-standard dentistry in a comfortable clinic environment.",

  // WhatsApp default pre-filled messages
  whatsapp_default_message: "Hello, I would like to book an appointment.",
  whatsapp_enquiry_message: "Hello, I would like to enquire about your dental services.",
};

// Convenience helpers
export const buildWhatsAppLink = (waNumber, message) => {
  const num = (waNumber || CLINIC_CONFIG.whatsapp || "").toString().replace(/\D/g, "");
  const txt = encodeURIComponent(message || CLINIC_CONFIG.whatsapp_default_message);
  return `https://wa.me/${num}?text=${txt}`;
};

export const buildTelLink = (phone) => {
  const digits = (phone || CLINIC_CONFIG.phone_tel).toString().replace(/\s+/g, "");
  return `tel:${digits}`;
};
