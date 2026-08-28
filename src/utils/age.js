/**
 * Mirrors src/utils/age.js in the API. Keep the two in sync — the server is the
 * authority (it rejects under-age registration outright); this copy exists so the
 * form can explain the rule before the user submits.
 */
export const MINIMUM_SELF_REGISTRATION_AGE = 18;

/** Whole years elapsed since `dateOfBirth`. Returns NaN for an invalid date. */
export function calculateAge(dateOfBirth) {
  const birth = new Date(dateOfBirth);
  if (Number.isNaN(birth.getTime())) return NaN;

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}
