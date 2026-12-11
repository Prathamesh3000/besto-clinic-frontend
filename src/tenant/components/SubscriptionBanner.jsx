import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Info, X } from 'lucide-react';
import { getSubscriptionOverview } from '../api';
import { useSafeTenantAuth } from '../../hooks/useSafeAuth';

const DISMISS_KEY = 'subscription_banner_dismissed_until';
const MIN_REFETCH_MS = 60 * 1000;

/**
 * Clinic-wide notice when the subscription needs attention.
 *
 * Without this the lifecycle worker silently downgrades an expired clinic to
 * free-tier features — staff just find things missing with nothing to act on.
 * Suspension and expiry are not dismissible; a soft "expiring soon" warning is,
 * for a day at a time.
 */
export default function SubscriptionBanner() {
  const [state, setState] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const location = useLocation();
  const { hasPermission, loading: authLoading } = useSafeTenantAuth();

  // /subscriptions/overview requires subscription:read. This banner renders in the
  // layout for every role, so without this check roles that lack it (e.g.
  // department_manager) 403 on every page load. Nothing is shown to them anyway —
  // the banner links to a page they cannot open.
  const canReadSubscription = hasPermission('subscription:read');

  const inFlightRef = useRef(false);
  const lastFetchRef = useRef(0);
  const lastErrorRef = useRef(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const refetch = useCallback((force) => {
    // Permissions arrive asynchronously; don't decide until they have.
    if (authLoading || !canReadSubscription) return;
    if (inFlightRef.current) return;
    if (!force && !lastErrorRef.current && Date.now() - lastFetchRef.current < MIN_REFETCH_MS) return;
    inFlightRef.current = true;
    lastFetchRef.current = Date.now();
    getSubscriptionOverview()
      .then((res) => {
        lastErrorRef.current = false;
        if (mountedRef.current) setState(res.data?.state || null);
      })
      .catch(() => { lastErrorRef.current = true; /* never block the app on this */ })
      .finally(() => { inFlightRef.current = false; });
  }, [authLoading, canReadSubscription]);

  // Initial load + on navigation (throttled).
  useEffect(() => { refetch(false); }, [refetch, location.pathname]);

  // Explicit refresh (e.g. right after a successful payment) bypasses the throttle.
  useEffect(() => {
    const onChanged = () => refetch(true);
    window.addEventListener('subscription-changed', onChanged);
    return () => window.removeEventListener('subscription-changed', onChanged);
  }, [refetch]);

  useEffect(() => {
    try {
      const until = Number(localStorage.getItem(DISMISS_KEY) || 0);
      if (until > Date.now()) setDismissed(true);
    } catch { /* storage unavailable — banner just stays visible */ }
  }, []);

  // Don't nag while they're already on the page that fixes it (it shows its own banner).
  if (!state || location.pathname.startsWith('/clinic/subscription')) return null;

  const plural = (n) => `${n} day${n === 1 ? '' : 's'}`;
  const trialDays = Number.isFinite(state.daysRemaining) ? Math.max(0, state.daysRemaining) : null;
  const liveTrial = state.isTrial && !state.isReadOnly && !state.isSuspended && !state.needsRenewal;

  // tone: 'info' (calm), 'warn' (<=7d), 'danger' (<=3d, read-only, expired, suspended)
  let tone = 'warn';
  let message;
  let cta = 'Manage plan';
  if (state.isReadOnly) {
    const n = Number.isFinite(state.graceDaysRemaining) ? Math.max(0, state.graceDaysRemaining) : null;
    tone = 'danger';
    message = `Your free trial has ended — the clinic is read-only. Upgrade ${n === null ? 'soon' : `within ${plural(n)}`} to keep your data and keep working.`;
    cta = 'Upgrade';
  } else if (state.isSuspended) {
    tone = 'danger';
    message = 'Your subscription is suspended — paid features are unavailable.';
    cta = 'Renew now';
  } else if (state.needsRenewal) {
    tone = 'danger';
    message = 'Your subscription has expired and your clinic is on free-tier limits.';
    cta = 'Renew now';
  } else if (liveTrial && trialDays !== null) {
    tone = trialDays <= 3 ? 'danger' : trialDays <= 7 ? 'warn' : 'info';
    message = trialDays === 0 ? 'Your free trial ends today' : `${plural(trialDays)} left in your free trial`;
    cta = 'Upgrade';
  } else if (state.expiringSoon) {
    message = `Your ${state.isTrial ? 'trial' : 'plan'} ends in ${plural(state.daysRemaining)}.`;
  } else {
    return null;
  }

  const canDismiss = tone !== 'danger';
  if (canDismiss && dismissed) return null;

  const hide = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + 24 * 60 * 60 * 1000));
    } catch { /* ignore */ }
    setDismissed(true);
  };

  const toneCls = {
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    warn: 'bg-amber-50 border-amber-200 text-amber-800',
    danger: 'bg-red-50 border-red-200 text-red-800',
  }[tone];

  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 text-sm border-b ${toneCls}`}>
      {tone === 'info' ? <Info className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
      <p className="flex-1 min-w-0">{message}</p>
      <Link
        to="/clinic/subscription"
        className="flex items-center gap-1 font-semibold hover:underline shrink-0"
      >
        {cta} <ArrowRight className="w-3.5 h-3.5" />
      </Link>
      {canDismiss && (
        <button onClick={hide} aria-label="Dismiss for today" className="p-1 rounded hover:bg-black/5 shrink-0">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
