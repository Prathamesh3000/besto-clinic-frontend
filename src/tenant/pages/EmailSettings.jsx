import { useState, useEffect, useCallback } from 'react';
import { Mail, ShieldCheck, Send, Trash2, Loader2, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import {
  getEmailSettings, saveEmailSettings, resendEmailCode, verifyEmailCode, removeEmailSettings,
} from '../api';
import { ErrorAlert, Spinner } from '../../platform/components/shared';
import { useToast } from '../ToastContext';

const inputCls = 'w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30';
const labelCls = 'block text-sm font-medium text-neutral-700 mb-1';

const fmt = (d) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');

export default function EmailSettings() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [editing, setEditing] = useState(false);
  const [provider, setProvider] = useState('gmail');
  const [form, setForm] = useState({ smtpHost: '', smtpPort: 587, smtpUser: '', smtpPass: '', fromName: '' });
  const [code, setCode] = useState('');
  const [formError, setFormError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    getEmailSettings()
      .then((res) => setData(res.data))
      .catch((e) => setError(e.message || 'Could not load email settings'))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const presets = data?.presets || {};
  const status = data?.status || 'none';
  const showForm = status === 'none' || editing;

  const pickProvider = (key) => {
    setProvider(key);
    if (presets[key]) setForm((f) => ({ ...f, smtpHost: presets[key].host, smtpPort: presets[key].port }));
  };
  useEffect(() => {
    if (provider === 'gmail' && presets.gmail && !form.smtpHost) pickProvider('gmail');
  }, [presets]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (name, fn, okMsg) => {
    setBusy(name);
    setFormError('');
    try {
      const res = await fn();
      setData((d) => ({ ...res.data, presets: d?.presets }));
      if (okMsg) showToast({ type: 'success', message: okMsg });
      return true;
    } catch (e) {
      setFormError(e.message || 'Something went wrong');
      return false;
    } finally {
      setBusy('');
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const ok = await run('save', () => saveEmailSettings({
      smtpHost: form.smtpHost.trim(),
      smtpPort: Number(form.smtpPort),
      smtpUser: form.smtpUser.trim(),
      smtpPass: form.smtpPass,
      fromName: form.fromName.trim() || undefined,
    }), 'Verification code sent to your email');
    if (ok) { setEditing(false); setCode(''); setForm((f) => ({ ...f, smtpPass: '' })); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-bold font-display text-neutral-900">Email Settings</h2>
        <p className="text-sm text-neutral-500 mt-1">
          Add your clinic&apos;s own email. Once approved, appointment emails to your doctors
          (confirmed, rescheduled, cancelled) are sent from it.
        </p>
      </div>

      {error && <ErrorAlert message={error} />}

      {status === 'approved' && !editing && (
        <div className="bg-white rounded-2xl border border-emerald-200 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-semibold text-neutral-900">Approved — sending from {data.fromEmail}</p>
              <p className="text-xs text-neutral-500">
                {data.fromName ? `Shown as "${data.fromName}" · ` : ''}via {data.smtpHost}:{data.smtpPort}
                {data.approvedAt ? ` · approved ${fmt(data.approvedAt)}` : ''}
              </p>
              {data.lastSentAt && <p className="text-xs text-neutral-500">Last email sent {fmt(data.lastSentAt)}</p>}
              {data.lastError && (
                <p className="text-xs text-red-600 mt-1 flex items-start gap-1">
                  <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" /> Last send failed: {data.lastError}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setEditing(true)} className="px-3 py-2 text-sm border border-neutral-300 rounded-lg hover:bg-neutral-50">
              Change email
            </button>
            <button
              disabled={!!busy}
              onClick={() => { if (confirm('Remove this email? Doctors will stop receiving appointment emails until you add one again.')) run('remove', removeEmailSettings, 'Email removed'); }}
              className="px-3 py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 flex items-center gap-1.5"
            >
              <Trash2 className="h-4 w-4" /> Remove
            </button>
          </div>
        </div>
      )}

      {status === 'pending' && !editing && (
        <div className="bg-white rounded-2xl border border-amber-200 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-neutral-900">Approve {data.fromEmail}</p>
              <p className="text-sm text-neutral-600">
                We sent a 6-digit code to that address{data.codeSentAt ? ` at ${fmt(data.codeSentAt)}` : ''}. Enter it
                below. Until then no appointment emails are sent.
              </p>
            </div>
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); run('verify', () => verifyEmailCode(code), 'Email approved'); }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              placeholder="123456"
              className="w-36 px-3 py-2 border border-neutral-300 rounded-lg text-lg tracking-[0.3em] text-center"
            />
            <button
              type="submit"
              disabled={code.length !== 6 || !!busy}
              className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg disabled:opacity-50 flex items-center gap-2"
            >
              {busy === 'verify' && <Loader2 className="h-4 w-4 animate-spin" />} Approve
            </button>
            <button
              type="button"
              disabled={!!busy}
              onClick={() => run('resend', resendEmailCode, 'New code sent')}
              className="px-3 py-2 text-sm border border-neutral-300 rounded-lg hover:bg-neutral-50 flex items-center gap-1.5"
            >
              <Send className="h-4 w-4" /> Resend code
            </button>
            <button type="button" onClick={() => setEditing(true)} className="px-3 py-2 text-sm text-neutral-600 hover:underline">
              Use a different email
            </button>
          </form>
          {formError && <p className="text-sm text-red-600">{formError}</p>}
        </div>
      )}

      {showForm && (
        <form onSubmit={submit} className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
          <div className="flex items-center gap-2 text-neutral-900 font-semibold">
            <Mail className="h-5 w-5 text-primary-600" /> {status === 'none' ? 'Add your clinic email' : 'Change email'}
          </div>

          <div>
            <label className={labelCls}>Email provider</label>
            <select value={provider} onChange={(e) => pickProvider(e.target.value)} className={inputCls}>
              {Object.entries(presets).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
              <option value="custom">Other (enter server)</option>
            </select>
          </div>

          {provider === 'custom' && (
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className={labelCls}>SMTP server</label>
                <input required value={form.smtpHost} onChange={(e) => setForm({ ...form, smtpHost: e.target.value })} placeholder="smtp.yourprovider.com" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Port</label>
                <select value={form.smtpPort} onChange={(e) => setForm({ ...form, smtpPort: e.target.value })} className={inputCls}>
                  {[587, 465, 25, 2525].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className={labelCls}>Email address</label>
            <input
              required type="email" autoComplete="off"
              value={form.smtpUser}
              onChange={(e) => setForm({ ...form, smtpUser: e.target.value })}
              placeholder="frontdesk@yourclinic.com"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>{['gmail', 'icloud'].includes(provider) ? 'App-specific password' : 'Password'}</label>
            <input
              required type="password" autoComplete="new-password"
              value={form.smtpPass}
              onChange={(e) => setForm({ ...form, smtpPass: e.target.value })}
              placeholder={provider === 'gmail' ? '16-character app password' : provider === 'icloud' ? 'xxxx-xxxx-xxxx-xxxx' : 'Email password'}
              className={inputCls}
            />
            {provider === 'icloud' && (
              <p className="text-xs text-neutral-500 mt-1 flex items-start gap-1">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                iCloud needs an app-specific password: appleid.apple.com → Sign-In and Security → App-Specific Passwords.
                Use your iCloud email address (not your Apple ID password).
              </p>
            )}
            {provider === 'gmail' && (
              <p className="text-xs text-neutral-500 mt-1 flex items-start gap-1">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                Gmail needs an App Password: Google Account → Security → 2-Step Verification → App passwords.
                Your normal Gmail password will not work.
              </p>
            )}
          </div>
          <div>
            <label className={labelCls}>Sender name <span className="text-neutral-400 font-normal">(optional)</span></label>
            <input value={form.fromName} onChange={(e) => setForm({ ...form, fromName: e.target.value })} placeholder="Smile Dental Clinic" maxLength={100} className={inputCls} />
          </div>

          {formError && (
            <div className="flex items-start gap-2 bg-red-50 text-red-700 px-3 py-2 rounded-lg text-sm border border-red-100">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> {formError}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button type="submit" disabled={!!busy} className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg disabled:opacity-50 flex items-center gap-2">
              {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Test &amp; send verification code
            </button>
            {editing && (
              <button type="button" onClick={() => { setEditing(false); setFormError(''); }} className="px-3 py-2 text-sm text-neutral-600 hover:underline">
                Cancel
              </button>
            )}
          </div>
          <p className="text-xs text-neutral-500">
            We log in to your mail account to check it works, then email the code to that address. Your password is stored
            encrypted and is never shown again.
          </p>
        </form>
      )}

      <div className="bg-neutral-50 rounded-2xl border border-neutral-200 p-4 text-sm text-neutral-600 space-y-1">
        <p className="font-medium text-neutral-800">Which emails does this send?</p>
        <p>To the doctor&apos;s own email (on their profile), whenever an appointment with them is confirmed, rescheduled or cancelled, with the patient, date, time and branch.</p>
        <p>If no approved email is set up, these emails are not sent.</p>
      </div>
    </div>
  );
}
