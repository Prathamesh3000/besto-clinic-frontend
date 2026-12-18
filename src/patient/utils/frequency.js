/** Human labels for prescription / care-task frequency codes. */
export const FREQ_LABELS = {
  once: 'Once daily', twice_daily: 'Twice daily', thrice_daily: '3x daily',
  four_times_daily: '4x daily', after_meals: 'After meals', before_meals: 'Before meals',
  bedtime: 'At bedtime', custom: 'Custom',
};

/** Label for a frequency code; free text passes through, unknown codes are humanised. */
export function freqLabel(code) {
  if (!code) return '';
  if (FREQ_LABELS[code]) return FREQ_LABELS[code];
  const s = String(code);
  return /^[a-z]+(_[a-z]+)+$/.test(s) ? s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) : s;
}
