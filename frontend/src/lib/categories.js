export const CATEGORY_ORDER = [
  'Preventive & Diagnostic',
  'Restorative & General Dentistry',
  'Cosmetic & Smile Enhancement',
  'Orthodontics & Aligners',
  'Advanced & Surgical Care',
  'Paediatric (Kids) Dentistry',
];

export const normalizeCategory = (s) =>
  String(s || '').replace(/\s*&\s*/g, ' & ').replace(/\s+/g, ' ').trim().toLowerCase();

// The categories the treatments actually use: the usual six first, then any new ones A to Z
export const categoriesFrom = (treatments) => {
  const used = Array.from(new Set((treatments || []).map((t) => t.category).filter(Boolean)));
  const known = CATEGORY_ORDER.filter((c) => used.includes(c));
  const extra = used.filter((c) => !CATEGORY_ORDER.includes(c)).sort((a, b) => a.localeCompare(b));
  return [...known, ...extra];
};