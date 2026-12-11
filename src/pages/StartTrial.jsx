import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import SEO from '../components/common/SEO';
import Button from '../components/common/Button';
import {
  ArrowRight, Eye, EyeOff, Loader2, AlertCircle, Sparkles, Shield, Zap, CheckCircle2,
} from 'lucide-react';
import { startTrial } from '../api/publicApi';
import { fadeUp, Input, ProvisioningStatusScreen } from './Register';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(\+91[\s-]?)?[6-9]\d{9}$/;

export default function StartTrial() {
  const [data, setData] = useState({
    clinicName: '', adminName: '', email: '', phone: '', adminPassword: '',
  });
  const [agreed, setAgreed] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [emailTaken, setEmailTaken] = useState(false);
  const [provisioning, setProvisioning] = useState(null);

  const set = (k) => (e) => {
    const value = e.target.value;
    setData((p) => ({ ...p, [k]: value }));
    if (errors[k]) setErrors((p) => { const n = { ...p }; delete n[k]; return n; });
    if (k === 'email') setEmailTaken(false);
  };

  const validate = () => {
    const e = {};
    if (!data.clinicName.trim()) e.clinicName = 'Clinic name is required';
    if (!data.adminName.trim()) e.adminName = 'Your name is required';
    if (!data.email.trim()) e.email = 'Email is required';
    else if (!EMAIL_RE.test(data.email)) e.email = 'Enter a valid email';
    if (!data.phone.trim()) e.phone = 'Mobile number is required';
    else if (!PHONE_RE.test(data.phone.replace(/[\s-]/g, ''))) e.phone = 'Enter a valid Indian mobile number';
    if (!data.adminPassword) e.adminPassword = 'Password is required';
    else if (data.adminPassword.length < 8) e.adminPassword = 'Minimum 8 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setSubmitError('');
    setEmailTaken(false);
    if (!validate()) return;
    if (!agreed) {
      setSubmitError('Please agree to the Terms of Service and Privacy Policy');
      return;
    }
    setSubmitting(true);
    try {
      const res = await startTrial({
        clinicName: data.clinicName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim() || undefined,
        adminName: data.adminName.trim(),
        adminPassword: data.adminPassword,
      });
      setProvisioning({ token: res.data.registrationToken, adminEmail: data.email.trim() });
    } catch (err) {
      const msg = err.message || '';
      if (/already has a clinic/i.test(msg)) {
        setEmailTaken(true);
        setSubmitError('This email already has a clinic.');
      } else if (/too many|rate limit|\(429\)/i.test(msg)) {
        setSubmitError('Too many attempts. Please wait a few minutes and try again.');
      } else {
        setSubmitError(msg || 'Could not start your trial. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (provisioning) {
    return (
      <>
        <SEO title="Setting Up Your Clinic" />
        <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-6 py-12">
          <div className="w-full max-w-lg">
            <ProvisioningStatusScreen token={provisioning.token} adminEmail={provisioning.adminEmail} />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO title="Start Your Free Trial" description="Start a 14-day free trial of BestoClinic. No credit card required." />
      <div className="min-h-screen flex">
        {/* Left panel — branding */}
        <div className="hidden lg:flex lg:w-[40%] relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-primary-950">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-primary-400/8 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4" />
          <div className="relative flex flex-col justify-between p-12 xl:p-16 w-full">
            <Link to="/" className="inline-flex items-center gap-3">
              <img src="/platform_admin/logo/Besto Clinic Logo.svg" alt="BestoClinic" className="w-10 h-10" />
              <span className="text-xl font-bold font-display text-white">BestoClinic</span>
            </Link>
            <div className="flex-1 flex flex-col justify-center max-w-md">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-xs font-medium text-primary-200 border border-white/10 mb-6 w-fit">
                <Sparkles className="h-3.5 w-3.5" /> 14-day free trial
              </span>
              <h1 className="text-3xl xl:text-4xl font-bold font-display text-white leading-tight mb-4">
                Try BestoClinic free for 14 days
              </h1>
              <p className="text-primary-200/70 text-base leading-relaxed mb-10">
                Set up your clinic in under a minute. No credit card, no commitment.
              </p>
              <div className="space-y-4">
                {[
                  { icon: Zap, title: 'Ready in minutes', desc: 'Your own isolated clinic workspace' },
                  { icon: Shield, title: 'No credit card', desc: 'Upgrade only if you love it' },
                  { icon: CheckCircle2, title: 'Full access', desc: 'Explore every feature during the trial' },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white/6 backdrop-blur-sm flex items-center justify-center border border-white/6 shrink-0">
                      <item.icon className="h-5 w-5 text-primary-300" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{item.title}</p>
                      <p className="text-xs text-primary-200/50 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-xs text-primary-400/50">© {new Date().getFullYear()} BestoClinic. All rights reserved.</p>
          </div>
        </div>

        {/* Right panel — form */}
        <div className="flex-1 flex flex-col bg-neutral-50 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 bg-primary-100/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
          <div className="flex-1 flex items-start justify-center px-6 py-8 overflow-y-auto">
            <div className="w-full max-w-[520px] relative">
              <div className="lg:hidden text-center mb-6">
                <Link to="/" className="inline-flex items-center gap-2.5">
                  <img src="/platform_admin/logo/Besto Clinic Logo.svg" alt="BestoClinic" className="w-9 h-9" />
                  <span className="text-2xl font-bold text-neutral-900">
                    Besto<span className="text-secondary-500">Clinic</span>
                  </span>
                </Link>
              </div>

              <div className="mb-6">
                <h2 className="text-xl font-bold font-display text-neutral-900">Start your free trial</h2>
                <p className="text-neutral-900/40 text-sm mt-1">14 days free · No credit card · Cancel anytime</p>
              </div>

              {submitError && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2.5 bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm border border-red-100 mb-4"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {submitError}
                    {emailTaken && (
                      <> <Link to="/clinic/login" className="font-semibold underline">Sign in</Link></>
                    )}
                  </span>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <motion.div
                  {...fadeUp}
                  className="bg-white/70 backdrop-blur-xl rounded-2xl border border-neutral-300/60 shadow-[var(--shadow-lg)] p-7 space-y-4"
                >
                  <Input label="Clinic Name *" value={data.clinicName} onChange={set('clinicName')} placeholder="Bright Smile Dental" error={errors.clinicName} autoComplete="organization" />
                  <Input label="Your Name *" value={data.adminName} onChange={set('adminName')} placeholder="Dr. Priya Sharma" error={errors.adminName} autoComplete="name" />
                  <Input label="Work Email *" type="email" value={data.email} onChange={set('email')} placeholder="you@yourclinic.com" error={errors.email} autoComplete="email" />
                  <Input label="Mobile *" type="tel" value={data.phone} onChange={set('phone')} placeholder="98765 43210" error={errors.phone} autoComplete="tel" />

                  <div>
                    <label className="block text-sm font-medium text-neutral-900/70 mb-1.5">Password *</label>
                    <div className="relative">
                      <input
                        type={showPw ? 'text' : 'password'}
                        className={`input-base pr-11 ${errors.adminPassword ? 'border-red-300' : ''}`}
                        value={data.adminPassword}
                        onChange={set('adminPassword')}
                        placeholder="Minimum 8 characters"
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(!showPw)}
                        aria-label={showPw ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-900/30 hover:text-neutral-900/50 transition-colors"
                      >
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {errors.adminPassword && <p className="text-xs text-red-500 mt-1.5">{errors.adminPassword}</p>}
                  </div>

                  <label className="flex items-start gap-3 cursor-pointer p-2 rounded-xl hover:bg-neutral-100/60 transition-colors">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-400"
                    />
                    <span className="text-xs text-neutral-900/60">
                      I agree to the <a href="#" className="text-primary-600 underline">Terms of Service</a> and{' '}
                      <a href="#" className="text-primary-600 underline">Privacy Policy</a>.
                    </span>
                  </label>

                  <Button type="submit" disabled={submitting} className="w-full">
                    {submitting ? (
                      <><Loader2 className="w-4 h-4 animate-spin mr-1.5" /> Creating your clinic...</>
                    ) : (
                      <>Start my 14-day free trial <ArrowRight className="w-4 h-4 ml-1.5" /></>
                    )}
                  </Button>
                  <p className="text-center text-xs text-neutral-900/40">14 days free · No credit card · Cancel anytime</p>
                </motion.div>
              </form>

              <p className="mt-5 text-center text-sm text-neutral-900/40">
                Already have an account?{' '}
                <Link to="/clinic/login" className="text-primary-600 hover:text-primary-700 font-semibold transition-colors">Sign in</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
