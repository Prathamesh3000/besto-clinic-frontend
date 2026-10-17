import { useState } from 'react';
import { useTenantAuth } from '../TenantAuthContext';
import { updateMyProfile } from '../api';
import { UserCog, Save, Check, AlertCircle, Mail, Phone, User as UserIcon, ShieldCheck } from 'lucide-react';

/**
 * My Profile - edit your own name, email and phone.
 *
 * Separate from Clinic Settings on purpose: that screen edits the *clinic*
 * (its name, its contact email, its address), this one edits *your account*.
 * The two were easy to confuse because both showed a field called "Email",
 * and changing the clinic's contact address has no effect on how you sign in.
 */

const inputCls = 'w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500 disabled:bg-neutral-50 disabled:text-neutral-500';
const labelCls = 'block text-sm text-neutral-900/60 mb-1';

const ROLE_LABELS = {
  super_admin: 'Super Admin', admin: 'Admin', doctor: 'Doctor',
  receptionist: 'Receptionist', support_staff: 'Support Staff',
  billing_officer: 'Billing Officer', accountant: 'Accountant',
  department_manager: 'Department Manager', it_support: 'IT Support',
  hr_manager: 'HR Manager', patient: 'Patient', guardian: 'Guardian',
};

export default function MyProfile() {
  const { user, clinic, updateUser } = useTenantAuth();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: 'success' });
  const [errors, setErrors] = useState({});

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setMsg({ text: '', type: 'success' });
  };

  const emailChanged = form.email.trim().toLowerCase() !== (user?.email || '').toLowerCase();
  const dirty = form.name !== (user?.name || '')
    || emailChanged
    || form.phone !== (user?.phone || '');

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    else if (form.name.length > 100) e.name = 'Must be 100 characters or fewer';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.phone && form.phone.length > 20) e.phone = 'Must be 20 characters or fewer';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setMsg({ text: '', type: 'success' });
    try {
      // Send only what changed, so a save that touches nothing is not sent at
      // all and the server's "at least one field" rule is never tripped.
      const payload = {};
      if (form.name !== user?.name) payload.name = form.name.trim();
      if (emailChanged) payload.email = form.email.trim().toLowerCase();
      if (form.phone !== (user?.phone || '')) payload.phone = form.phone.trim();

      const res = await updateMyProfile(payload);
      const saved = res.data || {};
      updateUser({ name: saved.name, email: saved.email, phone: saved.phone });
      setMsg({
        text: emailChanged
          ? `Saved. Sign in with ${saved.email} from now on - your password is unchanged.`
          : 'Profile updated.',
        type: 'success',
      });
    } catch (err) {
      setMsg({ text: err.message || 'Could not save your profile', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-display text-neutral-900">My Profile</h2>
          <p className="text-sm text-neutral-900/40 mt-0.5">Your own account details and sign-in email</p>
        </div>
        <button
          type="submit"
          disabled={saving || !dirty}
          className="shrink-0 flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 disabled:opacity-50 transition"
        >
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {msg.text && (
        <div className={`flex items-start gap-2 px-4 py-2.5 rounded-lg text-sm ${msg.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {msg.type === 'error' ? <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> : <Check className="h-4 w-4 shrink-0 mt-0.5" />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-neutral-200 shadow-[var(--shadow-sm)] p-6 space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-neutral-200">
          <div className="h-11 w-11 rounded-full bg-primary-600 text-white grid place-items-center font-semibold">
            {(form.name || 'U').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-neutral-900 truncate">{form.name || 'Unnamed'}</p>
            <p className="text-xs text-neutral-500 flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              {ROLE_LABELS[user?.role] || user?.role || 'User'}
              {clinic?.name ? ` · ${clinic.name}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label htmlFor="p-name" className={labelCls}>
              <span className="inline-flex items-center gap-1.5"><UserIcon className="h-3.5 w-3.5" /> Full Name</span>
            </label>
            <input id="p-name" value={form.name} onChange={(e) => set('name', e.target.value)}
              className={inputCls} placeholder="Dr. Omkar Jathar" />
            <p className="mt-1 text-xs text-neutral-900/40">Shown in the header, the greeting and anywhere your name appears to staff.</p>
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="p-email" className={labelCls}>
              <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> Sign-in Email</span>
            </label>
            <input id="p-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)}
              className={inputCls} />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="p-phone" className={labelCls}>
              <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Phone</span>
            </label>
            <input id="p-phone" value={form.phone} onChange={(e) => set('phone', e.target.value)}
              className={inputCls} placeholder="+91 98765 43210" />
            {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
          </div>
        </div>

        {emailChanged && (
          <div className="flex gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900/80 leading-relaxed">
              You are changing the address you sign in with. After saving, <span className="font-medium">{user?.email}</span> will
              no longer work &mdash; use <span className="font-medium">{form.email}</span> instead. Your password does not change.
            </p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 shadow-[var(--shadow-sm)] p-6">
        <h3 className="font-semibold font-display text-neutral-900 flex items-center gap-2 text-sm">
          <UserCog className="h-4 w-4 text-primary-600" /> This is your account, not the clinic
        </h3>
        <p className="text-xs text-neutral-900/50 mt-2 leading-relaxed">
          Editing here changes <span className="font-medium">you</span> &mdash; your name and the address you log in with.
          To change the clinic&apos;s own name, contact email, phone or address, use{' '}
          <span className="font-medium">Clinic Settings</span>. The email there is the address patients and
          suppliers write to, and changing it has no effect on how you sign in.
        </p>
      </div>
    </form>
  );
}
