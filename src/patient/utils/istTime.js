/**
 * Formatting for REAL timestamps (createdAt, expiresAt, access-log times) in the
 * clinic timezone. Do not use for appointment times (those are "fake UTC").
 */
const TZ = 'Asia/Kolkata';

export const fmtDateIST = (d) =>
  new Date(d).toLocaleDateString('en-IN', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });

export const fmtTimeIST = (d) =>
  new Date(d).toLocaleTimeString('en-IN', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();

export const fmtDateTimeIST = (d) => `${fmtDateIST(d)}, ${fmtTimeIST(d)}`;

/** Stable YYYY-MM-DD key of the IST calendar day. */
export const dayKeyIST = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ });

/** 'Today' / 'Yesterday' / long date, judged on the IST calendar. */
export function dayGroupLabelIST(d) {
  const key = dayKeyIST(d);
  const todayKey = dayKeyIST(new Date());
  const yesterdayKey = dayKeyIST(new Date(Date.now() - 86400000));
  if (key === todayKey) return 'Today';
  if (key === yesterdayKey) return 'Yesterday';
  return new Date(d).toLocaleDateString('en-IN', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
