import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check, Zap, AlertTriangle, Clock, TrendingUp, Loader2,
  CreditCard, ShieldCheck, RefreshCw, X, Users, HardDrive,
} from 'lucide-react';
import {
  getSubscriptionOverview, getSubscriptionQuote, createSubscriptionOrder,
  verifySubscriptionPayment, scheduleSubscriptionDowngrade, cancelSubscriptionDowngrade,
} from '../api';
import { loadRazorpayCheckout } from '../../lib/razorpayCheckout';
import JobToast from '../components/jobs/JobToast';
import { useSafeTenantAuth } from '../../hooks/useSafeAuth';

const CARD = 'bg-white rounded-2xl border border-neutral-200 shadow-[var(--shadow-sm)]';
const btnPrimary = 'px-5 py-2.5 text-sm font-semibold text-white rounded-xl bg-primary-600 hover:bg-primary-700 shadow-[var(--shadow-sm)] transition-all disabled:opacity-50';
const btnSecondary = 'px-4 py-2 text-sm font-medium text-neutral-700 rounded-xl border border-neutral-200 hover:bg-neutral-50 transition-all disabled:opacity-50';

const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

const STATUS_STYLE = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  trial: 'bg-blue-50 text-blue-700 border-blue-200',
  grace_period: 'bg-amber-50 text-amber-700 border-amber-200',
  suspended: 'bg-red-50 text-red-700 border-red-200',
  cancelled: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  none: 'bg-neutral-100 text-neutral-600 border-neutral-200',
};

export default function Subscription() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // subscription:read reaches this page; every purchase route additionally requires
  // subscription:purchase. Without this check a read-only role sees the full plan
  // picker and checkout and only discovers the 403 on click.
  const { hasPermission } = useSafeTenantAuth();
  const canPurchase = hasPermission('subscription:purchase');

  // selection
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [extraDoctors, setExtraDoctors] = useState(0);
  const [extraStorageUnits, setExtraStorageUnits] = useState(0);
  const [enabledFeatures, setEnabledFeatures] = useState([]);

  const [quote, setQuote] = useState(null);
  const [quoting, setQuoting] = useState(false);
  const [paying, setPaying] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getSubscriptionOverview();
      setData(res.data);
      if (res.data?.subscription?.billingCycle) setBillingCycle(res.data.subscription.billingCycle);
    } catch (err) {
      setToast({ type: 'error', title: 'Could not load subscription', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Deep link from an upgrade prompt: /clinic/subscription?plan=professional
  useEffect(() => {
    if (!canPurchase) return;
    const wanted = searchParams.get('plan');
    if (wanted && data?.plans?.some((p) => p.slug === wanted)) setSelectedPlan(wanted);
  }, [searchParams, data, canPurchase]);

  const addOns = useMemo(() => ({
    extraDoctors, extraStorageUnits, enabledFeatures, enabledModules: [],
  }), [extraDoctors, extraStorageUnits, enabledFeatures]);

  const hasAddOns = extraDoctors > 0 || extraStorageUnits > 0 || enabledFeatures.length > 0;

  // Read off `data` here rather than destructuring further down: the useMemo below
  // and upgradeOffersAddOns both evaluate during render, so a `const plans` declared
  // after them is still in the temporal dead zone and throws
  // "Cannot access 'plans' before initialization" on every render.
  const plans = data?.plans;

  // What the selected plan actually sells. A plan with add-ons disabled prices
  // them at zero server-side, so offering the inputs anyway is misleading.
  const selectedPlanObj = useMemo(
    () => plans?.find?.((p) => p.slug === selectedPlan) || null,
    [plans, selectedPlan],
  );
  const doctorAddOn = selectedPlanObj?.addOns?.doctors?.enabled ? selectedPlanObj.addOns.doctors : null;
  const storageAddOn = selectedPlanObj?.addOns?.storage?.enabled ? selectedPlanObj.addOns.storage : null;
  const sellableFeatures = selectedPlanObj?.featurePricing || [];
  const hasAnyAddOns = !!doctorAddOn || !!storageAddOn || sellableFeatures.length > 0;
  const doctorUnitPrice = billingCycle === 'yearly'
    ? doctorAddOn?.pricePerDoctorYearly : doctorAddOn?.pricePerDoctorMonthly;
  const storageUnitPrice = billingCycle === 'yearly'
    ? storageAddOn?.pricePerUnitYearly : storageAddOn?.pricePerUnitMonthly;
  const upgradeOffersAddOns = (plans || []).some(
    (p) => p.tier > (selectedPlanObj?.tier ?? -1) && (p.addOns?.doctors?.enabled || p.addOns?.storage?.enabled),
  );

  const clampAddOn = (value, max) => {
    const n = Math.max(0, Number(value) || 0);
    return max > 0 ? Math.min(n, max) : n;
  };

  // Quantities are meaningless once the plan changes — a Professional doctor
  // add-on doesn't carry over to a plan that doesn't sell one.
  useEffect(() => {
    setExtraDoctors(0);
    setExtraStorageUnits(0);
    setEnabledFeatures([]);
  }, [selectedPlan]);

  // Re-price whenever the selection changes. The server is the only thing that
  // decides what a change costs — this is display only.
  useEffect(() => {
    if (!selectedPlan) { setQuote(null); return undefined; }
    let cancelled = false;
    setQuoting(true);
    const t = setTimeout(() => {
      getSubscriptionQuote({ plan: selectedPlan, billingCycle, addOns })
        .then((res) => { if (!cancelled) setQuote(res.data); })
        .catch((err) => { if (!cancelled) setToast({ type: 'error', title: 'Could not price this change', message: err.message }); })
        .finally(() => { if (!cancelled) setQuoting(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [selectedPlan, billingCycle, addOns]);

  const clearSelection = () => {
    setSelectedPlan(null);
    setExtraDoctors(0);
    setExtraStorageUnits(0);
    setEnabledFeatures([]);
    setQuote(null);
    if (searchParams.get('plan')) {
      const next = new URLSearchParams(searchParams);
      next.delete('plan');
      setSearchParams(next, { replace: true });
    }
  };

  // The UI below is hidden without the permission; these guards stop a stale
  // selection or a deep link from firing a request the server will reject anyway.
  const handlePay = async () => {
    if (!canPurchase) return;
    if (!quote) return;
    setPaying(true);
    try {
      // Load checkout before creating the order so a script failure can't leave
      // an unpayable order behind.
      await loadRazorpayCheckout();
      const orderRes = await createSubscriptionOrder({ plan: selectedPlan, billingCycle, addOns });
      const order = orderRes.data;

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'BestoClinic',
        description: `${quote.plan.name} — ${billingCycle}`,
        order_id: order.orderId,
        handler: async (response) => {
          try {
            const res = await verifySubscriptionPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              plan: selectedPlan,
              billingCycle,
              addOns,
            });
            setData(res.data.overview);
            window.dispatchEvent(new Event('subscription-changed'));
            clearSelection();
            setToast({
              type: 'success',
              title: 'Plan updated',
              message: `You're now on ${res.data.quote.plan.name}. New limits are active immediately.`,
            });
          } catch (err) {
            setToast({ type: 'error', title: 'Payment could not be confirmed', message: err.message });
          } finally {
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
        theme: { color: '#6d5ff5' },
      });
      rzp.on('payment.failed', (resp) => {
        setToast({ type: 'error', title: 'Payment failed', message: resp.error?.description || 'Please try again' });
        setPaying(false);
      });
      rzp.open();
    } catch (err) {
      setToast({ type: 'error', title: 'Could not start payment', message: err.message });
      setPaying(false);
    }
  };

  const handleScheduleDowngrade = async () => {
    if (!canPurchase) return;
    setPaying(true);
    try {
      await scheduleSubscriptionDowngrade({ plan: selectedPlan, billingCycle, addOns });
      await load();
      clearSelection();
      setToast({ type: 'success', title: 'Downgrade scheduled', message: 'It takes effect at the end of your current period.' });
    } catch (err) {
      setToast({ type: 'error', title: 'Could not schedule downgrade', message: err.message });
    } finally {
      setPaying(false);
    }
  };

  const handleCancelScheduled = async () => {
    if (!canPurchase) return;
    try {
      await cancelSubscriptionDowngrade();
      await load();
      setToast({ type: 'success', title: 'Scheduled change cancelled', message: 'You stay on your current plan.' });
    } catch (err) {
      setToast({ type: 'error', title: 'Could not cancel', message: err.message });
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-24 text-neutral-400">Loading subscription…</div>;
  }
  if (!data) return null;

  const { subscription, state, limits } = data; // `plans` is derived above
  const statusCls = STATUS_STYLE[state.status] || STATUS_STYLE.none;

  return (
    <div className="space-y-6 max-w-6xl">
      {toast && (
        <div className="sticky top-4 z-50">
          <JobToast type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Subscription</h1>
        <p className="text-sm text-neutral-500 mt-1">Your plan, what you&apos;re using, and what you can move to</p>
      </div>

      {/* ── Lifecycle banner ── */}
      {(state.needsRenewal || state.expiringSoon || state.isSuspended || state.isReadOnly) && (
        <div className={`rounded-2xl border px-5 py-4 flex items-start gap-3 ${
          state.isSuspended || state.needsRenewal || state.isReadOnly
            ? 'bg-red-50 border-red-200 text-red-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}>
          <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold">
              {state.isSuspended
                ? 'Your subscription is suspended'
                : state.isReadOnly
                  ? 'Your free trial has ended — the clinic is read-only'
                  : state.needsRenewal
                  ? 'Your subscription has expired'
                  : `Your ${state.isTrial ? 'trial' : 'plan'} ends in ${state.daysRemaining} day${state.daysRemaining === 1 ? '' : 's'}`}
            </p>
            <p className="text-sm mt-0.5 opacity-90">
              {state.isReadOnly
                ? `You can view your data, but changes are disabled. Upgrade ${Number.isFinite(state.graceDaysRemaining) ? `within ${state.graceDaysRemaining} day${state.graceDaysRemaining === 1 ? '' : 's'}` : 'soon'} to keep your data and keep working.`
                : state.needsRenewal || state.isSuspended
                ? 'Paid features are unavailable until you renew. Choose a plan below to restore them.'
                : `Renews on ${fmtDate(state.expiresAt)}. Renew early to add time to your current period.`}
            </p>
          </div>
        </div>
      )}

      {/* ── Current plan + usage ── */}
      <div className={`${CARD} p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-neutral-900">
                {subscription?.planName || 'No plan'}
              </h2>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium border capitalize ${statusCls}`}>
                {String(state.status).replace('_', ' ')}
              </span>
            </div>
            <p className="text-sm text-neutral-500 mt-1">
              {subscription
                ? `${money(subscription.amount)} / ${subscription.billingCycle === 'yearly' ? 'year' : 'month'}`
                : 'Choose a plan to get started'}
              {state.expiresAt && ` · ${state.needsRenewal ? 'ended' : 'renews'} ${fmtDate(state.expiresAt)}`}
            </p>
          </div>
          {subscription?.scheduledChange?.plan && (
            <div className="flex items-center gap-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2">
              <Clock className="w-4 h-4 text-neutral-400" />
              <span className="text-neutral-600">
                Changing to <strong>{subscription.scheduledChange.plan}</strong> on {fmtDate(subscription.scheduledChange.effectiveAt)}
              </span>
              {canPurchase && (
                <button onClick={handleCancelScheduled} className="text-primary-600 hover:text-primary-700 font-medium">
                  Cancel
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {limits.map((l) => (
            <div key={l.key} className="rounded-xl border border-neutral-100 bg-neutral-50/60 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-neutral-500">{l.label}</p>
                {l.atLimit && <span className="text-[10px] font-semibold text-red-600 uppercase">At limit</span>}
              </div>
              <p className="text-lg font-bold text-neutral-900 mt-1">
                {l.used}
                <span className="text-sm font-medium text-neutral-400"> / {l.limit ?? '∞'}</span>
              </p>
              {l.percent !== null && (
                <div className="h-1.5 rounded-full bg-neutral-200 mt-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${l.percent >= 100 ? 'bg-red-500' : l.percent >= 80 ? 'bg-amber-500' : 'bg-primary-500'}`}
                    style={{ width: `${Math.max(3, l.percent)}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* The catalogue is readable by anyone who can open this page: a role
          without subscription:purchase still needs to see what the clinic could
          move to, and comparing prices costs nothing. Only the checkout below is
          actually gated. */}

      {/* ── Billing cycle ── */}
      <div className="flex items-center justify-center gap-3">
        <span className={`text-sm font-medium ${billingCycle === 'monthly' ? 'text-neutral-900' : 'text-neutral-400'}`}>Monthly</span>
        <button
          onClick={() => setBillingCycle((c) => (c === 'monthly' ? 'yearly' : 'monthly'))}
          className={`relative w-12 h-6 rounded-full transition-colors ${billingCycle === 'yearly' ? 'bg-primary-600' : 'bg-neutral-300'}`}
          aria-label="Toggle billing cycle"
        >
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${billingCycle === 'yearly' ? 'left-6' : 'left-0.5'}`} />
        </button>
        <span className={`text-sm font-medium ${billingCycle === 'yearly' ? 'text-neutral-900' : 'text-neutral-400'}`}>
          Yearly <span className="text-emerald-600 font-semibold">Save 20%</span>
        </span>
      </div>

      {/* ── Plans ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {plans.map((p) => {
          const price = billingCycle === 'yearly' ? p.pricing?.yearly : p.pricing?.monthly;
          const isSelected = selectedPlan === p.slug;
          return (
            <button
              key={p.slug}
              type="button"
              disabled={!canPurchase}
              onClick={canPurchase ? () => setSelectedPlan(isSelected ? null : p.slug) : undefined}
              className={`${CARD} p-5 text-left transition-all ${
                canPurchase ? 'hover:shadow-[var(--shadow-md)] cursor-pointer' : 'cursor-default'
              } ${isSelected ? 'ring-2 ring-primary-500 border-primary-300' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-neutral-900">{p.name}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">{p.description}</p>
                </div>
                {p.isCurrent && (
                  <span className="text-[10px] font-semibold uppercase text-primary-600 bg-primary-50 px-2 py-1 rounded-full shrink-0">
                    Current
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold text-neutral-900 mt-3">
                {price ? money(price) : 'Free'}
                {!!price && <span className="text-sm font-medium text-neutral-400">/{billingCycle === 'yearly' ? 'yr' : 'mo'}</span>}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {[
                  p.features?.maxDoctors && `${p.features.maxDoctors} doctors`,
                  p.features?.maxStaff && `${p.features.maxStaff} staff`,
                  p.features?.maxBranches && `${p.features.maxBranches} branches`,
                  p.features?.teleHealthEnabled && 'Telemedicine',
                  p.features?.jobPortalEnabled && 'Job portal',
                ].filter(Boolean).map((f) => (
                  <span key={f} className="text-[11px] text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded-md">{f}</span>
                ))}
              </div>
              {isSelected && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-primary-600 mt-3">
                  <Check className="w-3.5 h-3.5" /> Selected
                </p>
              )}
            </button>
          );
        })}
      </div>

      {!canPurchase && (
        <p className="text-sm text-neutral-500 text-center">
          Contact a clinic administrator to change your plan.
        </p>
      )}

      {/* ── Add-ons + checkout ── */}
      {canPurchase && selectedPlan && (
        <div className={`${CARD} p-6 space-y-5`}>
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-neutral-900">Add-ons</h3>
            <button onClick={clearSelection} className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Only what this plan actually sells. Rendering a fixed list meant a
              clinic could type "6 extra doctors" on a plan with add-ons disabled,
              watch the total stay unchanged, and get no explanation. */}
          {!hasAnyAddOns ? (
            <p className="text-sm text-neutral-500">
              {selectedPlanObj?.name} doesn&apos;t offer add-ons.
              {upgradeOffersAddOns && ' Higher plans let you buy extra doctors and storage on top of the plan.'}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {doctorAddOn && (
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3">
                    <span className="flex items-center gap-2 text-sm text-neutral-700">
                      <Users className="w-4 h-4 text-neutral-400" />
                      <span>
                        Extra doctors
                        <span className="block text-[11px] text-neutral-400">
                          {money(doctorUnitPrice)} each / {billingCycle === 'yearly' ? 'yr' : 'mo'}
                          {doctorAddOn.maxAdditional > 0 && ` · up to ${doctorAddOn.maxAdditional}`}
                        </span>
                      </span>
                    </span>
                    <input
                      type="number" min={0} max={doctorAddOn.maxAdditional || 500} value={extraDoctors}
                      onChange={(e) => setExtraDoctors(clampAddOn(e.target.value, doctorAddOn.maxAdditional))}
                      className="w-20 px-2 py-1 border border-neutral-200 rounded-lg text-sm text-right"
                    />
                  </label>
                )}
                {storageAddOn && (
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3">
                    <span className="flex items-center gap-2 text-sm text-neutral-700">
                      <HardDrive className="w-4 h-4 text-neutral-400" />
                      <span>
                        Extra storage
                        <span className="block text-[11px] text-neutral-400">
                          {money(storageUnitPrice)} per {Math.round((storageAddOn.unitSizeMB || 1024) / 1024)} GB
                          {storageAddOn.maxUnits > 0 && ` · up to ${storageAddOn.maxUnits}`}
                        </span>
                      </span>
                    </span>
                    <input
                      type="number" min={0} max={storageAddOn.maxUnits || 500} value={extraStorageUnits}
                      onChange={(e) => setExtraStorageUnits(clampAddOn(e.target.value, storageAddOn.maxUnits))}
                      className="w-20 px-2 py-1 border border-neutral-200 rounded-lg text-sm text-right"
                    />
                  </label>
                )}
              </div>

              {sellableFeatures.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {sellableFeatures.map((f) => {
                    const on = enabledFeatures.includes(f.featureKey);
                    const price = billingCycle === 'yearly' ? f.yearlyPrice : f.monthlyPrice;
                    return (
                      <button
                        key={f.featureKey}
                        onClick={() => setEnabledFeatures((prev) => (
                          on ? prev.filter((x) => x !== f.featureKey) : [...prev, f.featureKey]
                        ))}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                          on ? 'bg-primary-50 border-primary-300 text-primary-700' : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                        }`}
                      >
                        {on && <Check className="w-3 h-3 inline mr-1" />}{f.label} · {money(price)}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* Quote */}
          <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-4">
            {quoting ? (
              <p className="flex items-center gap-2 text-sm text-neutral-500">
                <Loader2 className="w-4 h-4 animate-spin" /> Pricing…
              </p>
            ) : quote ? (
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-neutral-600">
                  <span>{quote.plan.name} ({quote.billingCycle})</span>
                  <span>{money(quote.basePrice)}</span>
                </div>
                {quote.addOnBreakdown?.map((a) => (
                  <div key={a.type} className="flex justify-between text-neutral-600">
                    <span className="capitalize">{a.type}{a.quantity ? ` × ${a.quantity}` : ''}</span>
                    <span>{money(a.total)}</span>
                  </div>
                ))}
                {quote.proration && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Credit for {quote.proration.daysRemaining} unused days</span>
                    <span>−{money(quote.proration.proratedCredit)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 mt-2 border-t border-neutral-200 font-semibold text-neutral-900">
                  <span>{quote.intent === 'downgrade' ? 'Due now' : 'Pay now'}</span>
                  <span>{money(quote.amountDue)}</span>
                </div>
                {quote.intent === 'downgrade' && (
                  <p className="text-xs text-neutral-500 pt-1">
                    Downgrades apply at the end of your current period — nothing is charged today.
                  </p>
                )}
                {quote.proration && quote.amountDue === 0 && (
                  <p className="text-xs text-neutral-500 pt-1">
                    Your unused credit covers this change in full.
                  </p>
                )}
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-3">
            <button onClick={clearSelection} className={btnSecondary}>Cancel</button>
            {quote?.intent === 'downgrade' ? (
              <button onClick={handleScheduleDowngrade} disabled={paying} className={btnPrimary}>
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4" /> {paying ? 'Scheduling…' : 'Schedule downgrade'}
                </span>
              </button>
            ) : (
              <button onClick={handlePay} disabled={paying || quoting || !quote?.requiresPayment} className={btnPrimary}>
                <span className="flex items-center gap-2">
                  {quote?.intent === 'renew' ? <RefreshCw className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                  {paying ? 'Opening checkout…' : `${quote?.intent === 'renew' ? 'Renew' : 'Upgrade'} — ${money(quote?.amountDue)}`}
                </span>
              </button>
            )}
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-neutral-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            Payments are processed by Razorpay. The amount is calculated on our server and verified against the gateway before your plan changes.
          </p>
        </div>
      )}

      {!selectedPlan && (
        <p className="flex items-center justify-center gap-2 text-sm text-neutral-400 py-2">
          <Zap className="w-4 h-4" /> Select a plan above to see pricing
          {hasAddOns ? ' with your add-ons' : ' and add-ons'}
        </p>
      )}
      <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-400 pb-4">
        <CreditCard className="w-3.5 h-3.5" /> Need a custom or enterprise plan? Contact support.
      </div>
    </div>
  );
}
