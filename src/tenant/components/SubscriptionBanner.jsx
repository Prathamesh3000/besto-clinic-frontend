import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowRight, X } from 'lucide-react';
import { getSubscriptionOverview } from '../api';
import { useSafeTenantAuth } from '../../hooks/useSafeAuth';

const DISMISS_KEY = 'subscription_banner_dismissed_until';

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

  useEffect(() => {
    // Permissions arrive asynchronously; don't decide until they have.
    if (authLoading || !canReadSubscription) return undefined;
    let cancelled = false;
    getSubscriptionOverview()
      .then((res) => { if (!cancelled) setState(res.data?.state || null); })
      .catch(() => { /* never block the app on this */ });
    return () => { cancelled = true; };
  }, [authLoading, canReadSubscription]);

  useEffect(() => {
    const until = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (until > Date.now()) setDismissed(true);
  }, []);

  // Don't nag while they're already on the page that fixes it.
  if (!state || location.pathname.startsWith('/clinic/subscription')) return null;

  const critical = state.isSuspended || state.needsRenewal;
  if (!critical && !state.expiringSoon) return null;
  if (!critical && dismissed) return null;

  const hide = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + 24 * 60 * 60 * 1000));
    setDismissed(true);
  };

  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 text-sm border-b ${
      critical
        ? 'bg-red-50 border-red-200 text-red-800'
        : 'bg-amber-50 border-amber-200 text-amber-800'
    }`}>
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <p className="flex-1 min-w-0">
        {state.isSuspended
          ? 'Your subscription is suspended — paid features are unavailable.'
          : state.needsRenewal
            ? 'Your subscription has expired and your clinic is on free-tier limits.'
            : `Your ${state.isTrial ? 'trial' : 'plan'} ends in ${state.daysRemaining} day${state.daysRemaining === 1 ? '' : 's'}.`}
      </p>
      <Link
        to="/clinic/subscription"
        className="flex items-center gap-1 font-semibold hover:underline shrink-0"
      >
        {critical ? 'Renew now' : 'Manage plan'} <ArrowRight className="w-3.5 h-3.5" />
      </Link>
      {!critical && (
        <button onClick={hide} aria-label="Dismiss for today" className="p-1 rounded hover:bg-black/5 shrink-0">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
