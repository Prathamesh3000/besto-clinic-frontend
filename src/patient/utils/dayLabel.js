/**
 * Calendar-day arithmetic for appointment times.
 *
 * Appointment times use a "fake UTC" convention: the clinic's local wall time is
 * stored with a Z suffix, so the wall date is read with UTC getters. It is
 * compared with today's LOCAL calendar date (the patient's wall clock).
 *
 * Returns 0 for today, 1 for tomorrow, negative for past days, null if invalid.
 */
export function calendarDaysUntil(apptTime, now = new Date()) {
  const d = new Date(apptTime);
  if (Number.isNaN(d.getTime())) return null;
  const apptDay = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((apptDay - today) / 86400000);
}

/** 'Today' / 'Tomorrow' / 'In N days' / 'N days ago' label. */
export function daysUntilLabel(apptTime, now = new Date()) {
  const n = calendarDaysUntil(apptTime, now);
  if (n === null) return '';
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n < 0) return `${-n} days ago`;
  return `In ${n} days`;
}
