import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, X } from 'lucide-react';
import { useSafeTenantAuth } from '../../hooks/useSafeAuth';

const SUBSCRIPTION_PATH = '/clinic/subscription';
const THROTTLE_MS = 60 * 1000;

const fmtDate = (d) => {
  if (!d) return null;
  const dt = new Date(d);
  return Number.isNaN(dt.getTime())
    ? null
    : dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

/**
 * Listens for the 'subscription-blocked' event dispatched by tenant/api.js and shows
 *  - SUBSCRIPTION_READ_ONLY: a dismissible card (at most once a minute)
 *  - SUBSCRIPTION_BLOCKED:   a full-screen overlay (never on the subscription page,
 *    so the clinic can still pay). Leaving the page without paying is self-healing:
 *    the next refused call re-raises the event.
 */
export default function TrialEndedGate() {
  const [readOnly, setReadOnly] = useState(null); // detail | null
  const [blocked, setBlocked] = useState(null); // detail | null
  const lastShownRef = useRef(0);
  const navigate = useNavigate();
  const location = useLocation();
  const { hasPermission, logout } = useSafeTenantAuth();
  const canPurchase = typeof hasPermission === 'function' ? hasPermission('subscription:purchase') : false;
  const onSubscriptionPage = location.pathname.startsWith(SUBSCRIPTION_PATH);

  useEffect(() => {
    const handler = (e) => {
      const detail = e.detail || {};
      if (detail.code === 'SUBSCRIPTION_BLOCKED') {
        setBlocked(detail);
      } else if (detail.code === 'SUBSCRIPTION_READ_ONLY') {
        const now = Date.now();
        if (now - lastShownRef.current < THROTTLE_MS) return;
        lastShownRef.current = now;
        setReadOnly(detail);
      }
    };
    window.addEventListener('subscription-blocked', handler);
    return () => window.removeEventListener('subscription-blocked', handler);
  }, []);

  // On the subscription page: no overlay/card; drop stale state.
  useEffect(() => {
    if (onSubscriptionPage) {
      setBlocked(null);
      setReadOnly(null);
    }
  }, [onSubscriptionPage]);

  const goUpgrade = () => {
    setReadOnly(null);
    navigate(SUBSCRIPTION_PATH);
  };

  if (onSubscriptionPage) return null;

  if (blocked) {
    const status = blocked.subscriptionStatus;
    let title;
    let body;
    if (status === 'trial') {
      title = <>Your trial has ended &mdash; account locked</>;
      body = blocked.reason || 'Your clinic data is safe. Upgrade to a paid plan to regain access.';
    } else if (status === 'suspended') {
      title = 'Your account is suspended';
      body = 'Please renew your plan or contact support to restore access';
    } else {
      title = 'Your subscription has ended';
      body = 'Choose a plan to continue';
    }
    return (
      <div className="fixed inset-0 z-[100] bg-neutral-900/70 backdrop-blur-sm flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="trial-gate-title">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-red-100 flex items-center justify-center mb-4">
            <Lock className="w-7 h-7 text-red-600" />
          </div>
          <h2 id="trial-gate-title" className="text-xl font-bold text-neutral-900">{title}</h2>
          <p className="text-sm text-neutral-600 mt-2">{body}</p>
          <div className="mt-6 flex flex-col gap-2">
            {canPurchase ? (
              <button type="button" onClick={goUpgrade} className="w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold transition">
                Upgrade to continue
              </button>
            ) : (
              <p className="text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
                Ask your clinic owner to upgrade.
              </p>
            )}
            <button type="button" onClick={() => logout?.()} className="w-full py-2.5 rounded-xl border border-neutral-300 text-neutral-700 hover:bg-neutral-50 font-medium transition">
              Log out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (readOnly) {
    const lockDate = fmtDate(readOnly.lockAt);
    return (
      <div className="fixed inset-0 z-[90] bg-neutral-900/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="trial-readonly-title">
        <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-7">
          <button type="button" onClick={() => setReadOnly(null)} aria-label="Close" className="absolute top-3 right-3 p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100">
            <X className="w-4 h-4" />
          </button>
          <h2 id="trial-readonly-title" className="text-lg font-bold text-neutral-900">Your free trial has ended</h2>
          <p className="text-sm text-neutral-600 mt-2">
            You can view your data, but changes are disabled until you upgrade
            {lockDate ? ` (locks on ${lockDate})` : ''}.
          </p>
          <div className="mt-6 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setReadOnly(null)} className="px-4 py-2 rounded-xl text-sm font-medium text-neutral-600 hover:bg-neutral-100 transition">
              Not now
            </button>
            {canPurchase ? (
              <button type="button" onClick={goUpgrade} className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white transition">
                Upgrade now
              </button>
            ) : (
              <span className="text-sm font-medium text-amber-700">Ask your clinic owner to upgrade.</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
