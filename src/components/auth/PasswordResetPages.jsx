import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, ArrowRight, CheckCircle2, Loader2, Building2, Check } from 'lucide-react';
import { requestPasswordReset, resetPasswordWithToken } from '../../tenant/api';
import { platformForgotPassword, platformResetPassword } from '../../platform/api';

/**
 * Shared forgot / reset password pages for the three login portals.
 * variant: 'patient' | 'clinic' | 'platform'
 */
const VARIANTS = {
  patient: { title: 'Patient Portal', loginPath: '/patient/login', forgotPath: '/patient/forgot-password', askClinic: false },
  clinic: { title: 'Clinic Admin Portal', loginPath: '/clinic/login', forgotPath: '/clinic/forgot-password', askClinic: true },
  platform: { title: 'Platform Admin', loginPath: '/platform/login', forgotPath: '/platform/forgot-password', askClinic: false },
};

const inputCls = 'w-full px-4 py-3 rounded-xl border border-neutral-300/60 bg-white/80 text-sm text-neutral-900 placeholder:text-neutral-900/30 outline-none transition-all duration-200 focus:ring-2 focus:border-primary-400 focus:ring-primary-400/20';
const btnCls = 'w-full py-3 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold rounded-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-primary-600/20 flex items-center justify-center gap-2';

function Shell({ variant, heading, sub, children }) {
  const v = VARIANTS[variant];
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-6 py-10 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-72 h-72 bg-primary-100/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
      <div className="absolute bottom-0 left-0 w-56 h-56 bg-primary-50/30 rounded-full blur-3xl translate-y-1/3" />
      <div className="w-full max-w-[420px] relative">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl mb-3">
            <Lock className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-xl font-bold font-display text-neutral-900">{heading}</h1>
          <p className="text-neutral-900/40 text-sm mt-1">{sub || v.title}</p>
        </div>
        <div className="bg-white/70 backdrop-blur-xl rounded-2xl border border-neutral-300/60 shadow-[var(--shadow-lg)] p-7">
          {children}
        </div>
        <p className="text-center text-xs text-neutral-900/40 mt-6">
          <Link to={v.loginPath} className="inline-flex items-center gap-1 text-primary-600 hover:text-primary-700 font-medium">
            <ArrowLeft className="h-3 w-3" /> Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

function ErrorBox({ children }) {
  return (
    <div className="flex items-center gap-2.5 bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm border border-red-100 mb-5">
      <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center shrink-0"><span className="text-xs font-bold">!</span></div>
      <div>{children}</div>
    </div>
  );
}

export function ForgotPasswordPage({ variant }) {
  const v = VARIANTS[variant];
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [clinicCode, setClinicCode] = useState((searchParams.get('clinicCode') || '').toUpperCase());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setError('');
    setLoading(true);
    try {
      if (variant === 'platform') await platformForgotPassword(email);
      else await requestPasswordReset(email, clinicCode);
      setSent(true);
    } catch (err) {
      setError(err.status === 429 ? 'Too many requests. Please wait a while and try again.' : (err.message || 'Something went wrong. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <Shell variant={variant} heading="Check your email">
        <div className="text-center space-y-3">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
          <p className="text-sm text-neutral-900/70">If an account exists for that email, we have sent a reset link.</p>
          <p className="text-xs text-neutral-900/40">The link expires in 1 hour. Check your spam folder if you do not see it.</p>
          <button type="button" onClick={() => setSent(false)} className="text-xs text-primary-600 hover:text-primary-700 font-medium">
            Use a different email
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell variant={variant} heading="Forgot your password?" sub="Enter your email and we will send you a reset link">
      {error && <ErrorBox>{error}</ErrorBox>}
      <form onSubmit={submit} className="space-y-5">
        {v.askClinic && (
          <div>
            <label className="block text-sm font-medium text-neutral-900/70 mb-1.5">Clinic Code <span className="text-neutral-900/30 font-normal">(optional)</span></label>
            <div className="relative">
              <input
                type="text" value={clinicCode}
                onChange={(e) => setClinicCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                className={inputCls} placeholder="e.g. SMILE2847"
              />
              <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-900/20" />
            </div>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-neutral-900/70 mb-1.5">Email</label>
          <div className="relative">
            <input
              type="email" value={email} required autoFocus
              onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
              className={inputCls} placeholder="you@example.com"
            />
            <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-900/20" />
          </div>
        </div>
        <button type="submit" disabled={loading || !email} className={btnCls}>
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <>Send reset link <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>
    </Shell>
  );
}

const RULES = [
  { key: 'len', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { key: 'max', label: 'No more than 128 characters', test: (p) => p.length <= 128 },
  { key: 'mix', label: 'Mix of letters and numbers (recommended)', test: (p) => /[A-Za-z]/.test(p) && /\d/.test(p), soft: true },
];

export function ResetPasswordPage({ variant }) {
  const v = VARIANTS[variant];
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const clinicCode = searchParams.get('clinic') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [linkProblem, setLinkProblem] = useState(!token || (variant !== 'platform' && !clinicCode));
  const [done, setDone] = useState(false);

  const checks = useMemo(() => RULES.map((r) => ({ ...r, ok: r.test(password) })), [password]);
  const valid = checks.filter((c) => !c.soft).every((c) => c.ok) && password === confirm;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) return;
    setError('');
    setLoading(true);
    try {
      if (variant === 'platform') await platformResetPassword({ token, newPassword: password });
      else await resetPasswordWithToken({ token, newPassword: password, clinicCode });
      setDone(true);
    } catch (err) {
      if (err.status === 400 && /invalid|expired/i.test(err.message || '')) setLinkProblem(true);
      else setError(err.status === 429 ? 'Too many attempts. Please wait and try again.' : (err.message || 'Could not reset password.'));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <Shell variant={variant} heading="Password updated">
        <div className="text-center space-y-4">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
          <p className="text-sm text-neutral-900/70">Your password has been reset and you have been signed out of all devices.</p>
          <Link to={v.loginPath} className={btnCls}>Go to sign in <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </Shell>
    );
  }

  if (linkProblem) {
    return (
      <Shell variant={variant} heading="Link invalid or expired">
        <div className="text-center space-y-4">
          <p className="text-sm text-neutral-900/70">This reset link is invalid, has expired, or has already been used. Reset links are valid for 1 hour and work once.</p>
          <Link to={v.forgotPath} className={btnCls}>Request a new link <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell variant={variant} heading="Set a new password" sub="Choose a strong password you have not used before">
      {error && <ErrorBox>{error}</ErrorBox>}
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-neutral-900/70 mb-1.5">New password</label>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'} value={password} required autoFocus maxLength={128}
              onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
              className={`${inputCls} pr-11`} placeholder="New password" autoComplete="new-password"
            />
            <button type="button" onClick={() => setShowPw(!showPw)} aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-900/30 hover:text-neutral-900/50">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <ul className="mt-2 space-y-1">
            {checks.map((c) => (
              <li key={c.key} className={`flex items-center gap-1.5 text-[11px] ${c.ok ? 'text-emerald-600' : 'text-neutral-900/40'}`}>
                <Check className={`h-3 w-3 ${c.ok ? '' : 'opacity-30'}`} /> {c.label}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-900/70 mb-1.5">Confirm password</label>
          <input
            type={showPw ? 'text' : 'password'} value={confirm} required maxLength={128}
            onChange={(e) => setConfirm(e.target.value)}
            className={inputCls} placeholder="Re-enter password" autoComplete="new-password"
          />
          {confirm && password !== confirm && <p className="text-xs text-red-500 mt-1.5">Passwords do not match</p>}
        </div>
        <button type="submit" disabled={loading || !valid} className={btnCls}>
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Updating...</> : <>Reset password <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>
    </Shell>
  );
}
