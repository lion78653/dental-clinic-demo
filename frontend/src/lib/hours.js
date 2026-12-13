import { DAY_NAMES, withDayHours } from './validation';

const SHORT = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' };
const tidy = (t) => String(t || '').replace(/^0/, ''); // "08:00 PM" shows as "8:00 PM"

const hoursText = (h, withBreak) => {
  if (!h) return 'Closed';
  const bp = (h.break_periods || [])[0];
  const base = `${tidy(h.opening_time)} – ${tidy(h.closing_time)}`;
  return withBreak && bp ? `${base} (break ${tidy(bp.start)} – ${tidy(bp.end)})` : base;
};

// Groups neighbouring days that share the same hours:
// [{ label: 'Mon – Fri', hours: '10:00 AM – 8:00 PM' }, { label: 'Sun', hours: 'Closed' }]
export const formatHoursGroups = (schedule, withBreak = false) => {
  const dh = withDayHours(schedule || {}).day_hours || {};
  if (!Object.keys(dh).length) return [];
  const groups = [];
  DAY_NAMES.forEach((day) => {
    const text = hoursText(dh[day], withBreak);
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.days.push(day);
    else groups.push({ text, days: [day] });
  });
  return groups.map((g) => ({
    label: g.days.length === 1 ? SHORT[g.days[0]] : `${SHORT[g.days[0]]} – ${SHORT[g.days[g.days.length - 1]]}`,
    hours: g.text,
  }));
};