import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { getPatientRegistrationStats } from '../../api';
import { REFERRAL_LABELS } from '../../components/patientForm/formUtils';

const cardCls = 'bg-white rounded-2xl border border-neutral-200 shadow-[var(--shadow-sm)]';

const PERIODS = [
  { key: 'today', label: 'New today', vs: 'yesterday' },
  { key: 'thisWeek', label: 'New this week', vs: 'last week' },
  { key: 'thisMonth', label: 'New this month', vs: 'last month' },
];

function Change({ current, previous, vs }) {
  if (previous === undefined || previous === null) return null;
  const diff = current - previous;
  const Icon = diff > 0 ? TrendingUp : diff < 0 ? TrendingDown : Minus;
  const tone = diff > 0 ? 'text-secondary-700 bg-secondary-50' : diff < 0 ? 'text-red-700 bg-red-50' : 'text-neutral-500 bg-neutral-100';
  const pct = previous > 0 ? ` (${Math.abs(Math.round((diff / previous) * 100))}%)` : '';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${tone}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {diff === 0 ? 'Same' : `${diff > 0 ? '+' : '-'}${Math.abs(diff)}${pct}`} vs {vs}
    </span>
  );
}

function Bars({ items, total, colors }) {
  return (
    <ul className="space-y-2.5">
      {items.map(([k, v], i) => (
        <li key={k}>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-neutral-600">{REFERRAL_LABELS[k] || k}</span>
            <span className="font-semibold text-neutral-800">{v}</span>
          </div>
          <div className="h-2 rounded-full bg-neutral-100 overflow-hidden" role="presentation">
            <div className="h-full rounded-full" style={{ width: `${total ? (v / total) * 100 : 0}%`, background: colors[i % colors.length] }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const COLORS = ['#2E5FA2', '#4CA626', '#5488D0', '#F59E0B', '#8B5CF6', '#9CA3AF'];

/**
 * New-patient KPIs. Fails soft: any error (no permission, older backend)
 * hides the section so the rest of the dashboard is unaffected.
 */
export default function NewPatientsPanel() {
  const [stats, setStats] = useState(undefined); // undefined=loading, null=unavailable

  useEffect(() => {
    let cancelled = false;
    getPatientRegistrationStats()
      .then((res) => { if (!cancelled) setStats(res?.data ?? res ?? null); })
      .catch(() => { if (!cancelled) setStats(null); });
    return () => { cancelled = true; };
  }, []);

  if (stats === null) return null;
  if (stats === undefined) {
    return <div className={`${cardCls} h-40 animate-pulse`} aria-hidden="true" />;
  }
  if (typeof stats !== 'object' || stats.today === undefined) return null;

  const bySource = stats.bySource || {};
  const srcTotal = (bySource.reception || 0) + (bySource.qr || 0);
  const referrals = Object.entries(stats.byReferral || {}).sort((a, b) => b[1] - a[1]);
  const refTotal = referrals.reduce((s, [, v]) => s + v, 0);

  return (
    <section aria-label="New patients" className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary-50"><UserPlus className="h-4 w-4 text-primary-600" /></div>
          <h2 className="text-[15px] font-semibold font-display text-neutral-900">New Patients</h2>
        </div>
        <Link to="/clinic/new-patients" className="text-xs font-medium text-primary-600 hover:text-primary-700">View all</Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {PERIODS.map((p) => (
          <div key={p.key} className={`${cardCls} p-5`}>
            <p className="text-xs font-medium text-neutral-500">{p.label}</p>
            <p className="text-[28px] font-bold font-display text-neutral-900 leading-tight mt-1">{stats[p.key] ?? 0}</p>
            <div className="mt-2"><Change current={stats[p.key] ?? 0} previous={stats.previous?.[p.key]} vs={p.vs} /></div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={`${cardCls} p-5`}>
          <h3 className="text-sm font-semibold font-display text-neutral-900 mb-1">Registration source</h3>
          <p className="text-[11px] text-neutral-400 mb-4">Last 30 days</p>
          {srcTotal === 0 ? (
            <p className="text-xs text-neutral-400">No registrations yet.</p>
          ) : (
            <>
              <div className="flex h-3 rounded-full overflow-hidden bg-neutral-100" role="img"
                aria-label={`Reception ${bySource.reception || 0}, QR ${bySource.qr || 0}`}>
                <div style={{ width: `${((bySource.reception || 0) / srcTotal) * 100}%`, background: '#4CA626' }} />
                <div style={{ width: `${((bySource.qr || 0) / srcTotal) * 100}%`, background: '#2E5FA2' }} />
              </div>
              <div className="flex gap-5 mt-3 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: '#4CA626' }} />Reception <b className="text-neutral-900">{bySource.reception || 0}</b></span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: '#2E5FA2' }} />QR <b className="text-neutral-900">{bySource.qr || 0}</b></span>
              </div>
            </>
          )}
        </div>

        <div className={`${cardCls} p-5`}>
          <h3 className="text-sm font-semibold font-display text-neutral-900 mb-1">How patients found us</h3>
          <p className="text-[11px] text-neutral-400 mb-4">This month</p>
          {referrals.length === 0 ? (
            <p className="text-xs text-neutral-400">No referral data yet.</p>
          ) : (
            <Bars items={referrals} total={refTotal} colors={COLORS} />
          )}
        </div>
      </div>
    </section>
  );
}
