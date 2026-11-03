/** Shared helpers for the digital patient registration form. */

export const REFERRAL_LABELS = {
  self: 'Self',
  google: 'Google',
  friend_relative: 'Friend / Relative',
  doctor: 'Doctor',
  social_media: 'Social Media',
  unknown: 'Not specified',
};

export const CUSTOM_TYPES = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'select', label: 'Dropdown' },
  { value: 'checkbox', label: 'Checkbox' },
];

export const MAX_FIELDS = 30;
export const MAX_SIGNATURE_BYTES = 300 * 1024;

export const inputCls = 'w-full px-3.5 py-2.5 border border-neutral-200 rounded-xl text-sm bg-white text-neutral-900 placeholder:text-neutral-400 focus:border-primary-300 focus:ring-2 focus:ring-primary-100 outline-none transition-all';
export const labelCls = 'block text-xs font-semibold text-neutral-500 mb-1.5';
export const cardCls = 'bg-white rounded-2xl border border-neutral-200 shadow-[var(--shadow-sm)]';
export const btnPrimary = 'px-5 py-2.5 text-sm font-semibold text-white rounded-lg bg-primary-600 hover:bg-primary-700 shadow-[var(--shadow-sm)] transition-all disabled:opacity-50 disabled:cursor-not-allowed';
export const btnGhost = 'px-4 py-2.5 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition disabled:opacity-50 disabled:cursor-not-allowed';

export const sortedFields = (fields) =>
  [...(fields || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

/** Estimated decoded size of a data URL in bytes. */
export function dataUrlBytes(dataUrl) {
  if (!dataUrl) return 0;
  const i = dataUrl.indexOf(',');
  const b64 = i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - pad;
}

const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || v === false;

/** Client-side validation of enabled fields. Returns { [key]: message }. */
export function validateRegistration(fields, answers, signature) {
  const errors = {};
  for (const f of fields || []) {
    if (!f.enabled) continue;
    const label = f.label || f.key;
    const v = f.type === 'signature' ? signature : answers[f.key];
    if (isEmpty(v)) {
      if (f.required) errors[f.key] = f.type === 'checkbox' ? `Please tick "${label}"` : `${label} is required`;
      continue;
    }
    if (f.type === 'phone') {
      const len = String(v).trim().length;
      if (len < 10 || len > 15) errors[f.key] = `${label} must be 10-15 characters`;
    } else if (f.type === 'number') {
      const n = Number(v);
      if (Number.isNaN(n)) errors[f.key] = `${label} must be a number`;
      else if (f.key === 'age' && (n < 0 || n > 120)) errors[f.key] = 'Age must be between 0 and 120';
      else if (n < 0) errors[f.key] = `${label} cannot be negative`;
    } else if ((f.type === 'radio' || f.type === 'select') && f.options?.length) {
      if (!f.options.some((o) => o.value === v)) errors[f.key] = `Choose a valid option for ${label}`;
    }
  }
  return errors;
}

/** Build the POST body (contract "Submission body") from form state. */
export function buildSubmission(form, answers, signature) {
  const out = {};
  for (const f of form.fields || []) {
    if (!f.enabled || f.type === 'signature') continue;
    const v = answers[f.key];
    if (f.type === 'checkbox') { if (v) out[f.key] = true; continue; }
    if (isEmpty(v)) continue;
    out[f.key] = f.type === 'number' ? Number(v) : typeof v === 'string' ? v.trim() : v;
  }
  const body = { formVersion: form.version, answers: out };
  const sigField = (form.fields || []).find((f) => f.type === 'signature' && f.enabled);
  if (sigField && signature) body.signature = signature;
  return body;
}

export const slugify = (s) =>
  String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);
