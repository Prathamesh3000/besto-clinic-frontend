import { useState, useEffect } from 'react';
import {
  Activity, AlertTriangle, CalendarX2, Check, ChevronDown, ChevronUp,
  FileText, Lock, Plus, Printer, Stethoscope,
} from 'lucide-react';
import { getPatientTreatmentHistory, lockSitting, setSittingCompletion } from '../api';
import { PlanForm, SittingForm, ComplaintForm, StatusForm } from './TreatmentPlanForms';
import { Spinner, EmptyState, ErrorAlert } from '../../platform/components/shared';

/**
 * Treatment History — every course of treatment for one patient.
 *
 * Written for the moment a patient disputes their treatment, so it deliberately
 * shows the unflattering parts: sittings they missed, complaints still open, and
 * whether a record was signed off and locked. A history that only showed the
 * tidy parts would be no use in the conversation it exists for.
 */

const STATUS_STYLES = {
  planned:     { label: 'Planned',     cls: 'bg-neutral-100 text-neutral-600' },
  in_progress: { label: 'In progress', cls: 'bg-blue-50 text-blue-700' },
  completed:   { label: 'Completed',   cls: 'bg-emerald-50 text-emerald-700' },
  abandoned:   { label: 'Abandoned',   cls: 'bg-amber-50 text-amber-700' },
};

const ACTION_LABELS = {
  reexamination: 'Re-examination',
  extra_sitting: 'Extra sitting',
  medication: 'Medication',
  referral: 'Referral',
  none: 'No action',
};

function fmtDate(d) {
  if (!d) return '--';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '--';
  return dt.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Pain is clinical data, so the scale reads as severity rather than decoration. */
function painTone(level) {
  if (level === null || level === undefined) return 'bg-neutral-100 text-neutral-500';
  if (level === 0) return 'bg-emerald-50 text-emerald-700';
  if (level <= 3) return 'bg-yellow-50 text-yellow-700';
  if (level <= 6) return 'bg-orange-50 text-orange-700';
  return 'bg-red-50 text-red-700';
}

function ProgressBar({ completed, total, missed }) {
  const done = total > 0 ? (completed / total) * 100 : 0;
  const miss = total > 0 ? (missed / total) * 100 : 0;
  return (
    <div className="h-2 w-full rounded-full bg-neutral-100 overflow-hidden flex">
      <div className="bg-emerald-500 h-full" style={{ width: `${done}%` }} />
      <div className="bg-amber-400/70 h-full" style={{ width: `${Math.min(miss, 100 - done)}%` }} />
    </div>
  );
}

function Sitting({ s, onChanged, canEdit }) {
  const [open, setOpen] = useState(false);
  const [complaining, setComplaining] = useState(false);
  const missed = s.patientAttended === false;
  const complaints = s.complaints || [];
  const openComplaints = complaints.filter((c) => !c.resolvedAt);

  return (
    <div className={`rounded-xl border p-3.5 ${missed ? 'border-amber-200 bg-amber-50/40' : 'border-neutral-200'}`}>
      <div className="flex items-start gap-3">
        <div className={`h-7 w-7 rounded-lg grid place-items-center shrink-0 text-xs font-bold ${
          missed ? 'bg-amber-100 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}
        >
          {missed ? <CalendarX2 className="h-3.5 w-3.5" /> : s.sittingNumber}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <p className="text-sm font-semibold text-neutral-900">
              {missed ? 'Did not attend' : (s.procedure || s.treatment || `Sitting ${s.sittingNumber}`)}
            </p>
            <span className="text-xs text-neutral-500 shrink-0">{fmtDate(s.completedAt || s.createdAt)}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {s.doctor?.name && (
              <span className="text-xs text-neutral-500">{s.doctor.name}</span>
            )}
            {typeof s.painLevel === 'number' && (
              <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${painTone(s.painLevel)}`}>
                Pain {s.painLevel}/10
              </span>
            )}
            {!missed && s.status !== 'completed' && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                Still in progress
              </span>
            )}
            {!missed && s.status === 'completed' && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                Done
              </span>
            )}
            {s.locked && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600 inline-flex items-center gap-1">
                <Lock className="h-3 w-3" /> Signed off
              </span>
            )}
            {openComplaints.length > 0 && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-red-50 text-red-700 font-medium">
                {openComplaints.length} open complaint{openComplaints.length !== 1 ? 's' : ''}
              </span>
            )}
            {(canEdit || complaints.length > 0 || (s.addenda || []).length > 0 || s.notes) && (
              <button
                onClick={() => setOpen(!open)}
                className="text-[11px] text-primary-600 hover:text-primary-700 inline-flex items-center gap-0.5 ml-auto"
              >
                {open ? 'Less' : 'Details'}
                {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            )}
          </div>

          {open && (
            <div className="mt-3 space-y-2.5 border-t border-neutral-200/70 pt-2.5">
              {s.notes && <p className="text-xs text-neutral-600 whitespace-pre-line">{s.notes}</p>}

              {complaints.map((c, i) => (
                <div key={c._id || i} className="rounded-lg bg-red-50/70 border border-red-100 p-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-red-800">
                      Patient reported pain {c.painLevel}/10
                    </span>
                    <span className="text-[11px] text-red-700/70">{fmtDate(c.reportedAt)}</span>
                  </div>
                  <p className="text-xs text-red-900/80 mt-1">{c.symptoms}</p>
                  <p className="text-[11px] text-red-700/70 mt-1">
                    Action: {ACTION_LABELS[c.followUpAction] || c.followUpAction}
                    {c.resolvedAt ? ` · resolved ${fmtDate(c.resolvedAt)}` : ' · unresolved'}
                  </p>
                </div>
              ))}

              {(s.addenda || []).map((a, i) => (
                <div key={a._id || i} className="rounded-lg bg-neutral-50 border border-neutral-200 p-2.5">
                  <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wide">
                    Addendum · {fmtDate(a.createdAt)}
                  </p>
                  <p className="text-xs text-neutral-700 mt-1">{a.note}</p>
                  {a.reason && <p className="text-[11px] text-neutral-500 mt-0.5">Reason: {a.reason}</p>}
                </div>
              ))}

              {canEdit && !missed && !complaining && (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setComplaining(true)}
                    className="text-[11px] font-medium text-red-600 hover:text-red-700"
                  >
                    + Patient reporting pain
                  </button>
                  {!s.locked && (
                    <button
                      onClick={() => setSittingCompletion(s._id, { completed: s.status !== 'completed' }).then(onChanged)}
                      className="text-[11px] font-medium text-emerald-700 hover:text-emerald-800"
                    >
                      {s.status === 'completed' ? 'Reopen sitting' : 'Mark as done'}
                    </button>
                  )}
                  {!s.locked && (
                    <button
                      onClick={() => lockSitting(s._id).then(onChanged)}
                      className="text-[11px] font-medium text-neutral-500 hover:text-neutral-700 ml-auto inline-flex items-center gap-1"
                      title="Sign off this record. It can no longer be edited, only appended to."
                    >
                      <Lock className="h-3 w-3" /> Sign off
                    </button>
                  )}
                </div>
              )}

              {complaining && (
                <ComplaintForm
                  sitting={s}
                  onSaved={() => { setComplaining(false); onChanged(); }}
                  onCancel={() => setComplaining(false)}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PlanCard({ plan, onChanged, canEdit }) {
  const [adding, setAdding] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const p = plan.progress || {};
  const st = STATUS_STYLES[plan.status] || STATUS_STYLES.planned;

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h4 className="font-semibold text-neutral-900">{plan.title}</h4>
          <p className="text-xs text-neutral-500 mt-0.5">
            {plan.doctor?.name || 'Unassigned'}
            {plan.startDate ? ` · started ${fmtDate(plan.startDate)}` : ''}
            {plan.estimatedCost ? ` · ₹${plan.estimatedCost.toLocaleString('en-IN')}` : ''}
          </p>
        </div>
        {canEdit && plan.status !== 'completed' ? (
          <button
            onClick={() => setChangingStatus((v) => !v)}
            className={`text-[11px] font-semibold px-2 py-1 rounded shrink-0 inline-flex items-center gap-1 hover:ring-1 hover:ring-neutral-300 transition ${st.cls}`}
            title="Change treatment status"
          >
            {st.label} <ChevronDown className="h-3 w-3" />
          </button>
        ) : (
          <span className={`text-[11px] font-semibold px-2 py-1 rounded shrink-0 ${st.cls}`}>{st.label}</span>
        )}
      </div>

      {changingStatus && (
        <StatusForm
          plan={plan}
          onSaved={() => { setChangingStatus(false); onChanged(); }}
          onCancel={() => setChangingStatus(false)}
        />
      )}

      {/* The headline the clinic needs in a dispute, stated plainly. */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between text-sm mb-1.5">
          <span className="font-medium text-neutral-800">
            {p.completed} of {p.totalSittings} sittings done
          </span>
          <span className="text-xs text-neutral-500">
            {p.remaining} remaining{p.missed > 0 ? ` · ${p.missed} missed` : ''}
          </span>
        </div>
        <ProgressBar completed={p.completed} total={p.totalSittings} missed={p.missed} />
      </div>

      {p.stillInPain && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 border border-red-100 px-3 py-2.5">
          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          <p className="text-xs text-red-900/80">
            Patient still reporting pain ({p.lastReportedPain}/10) at the most recent sitting
            {p.openComplaints > 0 ? ` · ${p.openComplaints} unresolved complaint${p.openComplaints !== 1 ? 's' : ''}` : ''}.
          </p>
        </div>
      )}

      {plan.consent?.given && (
        <p className="mt-3 text-[11px] text-neutral-500 inline-flex items-center gap-1">
          <Check className="h-3 w-3 text-emerald-600" />
          Consent recorded {plan.consent.date ? fmtDate(plan.consent.date) : ''}
        </p>
      )}

      {plan.plannedSteps?.length > 0 && (
        <details className="mt-3 group">
          <summary className="text-xs text-neutral-500 cursor-pointer hover:text-neutral-700 list-none inline-flex items-center gap-1">
            <FileText className="h-3 w-3" /> Agreed plan ({plan.plannedSteps.length} steps)
          </summary>
          <ol className="mt-2 space-y-1 text-xs text-neutral-600 list-decimal list-inside">
            {plan.plannedSteps.map((s) => (
              <li key={s.sittingNumber}>{s.description}</li>
            ))}
          </ol>
        </details>
      )}

      {plan.sittings?.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">What happened</p>
          {plan.sittings.map((s) => (
            <Sitting key={s._id} s={s} onChanged={onChanged} canEdit={canEdit} />
          ))}
        </div>
      )}

      {canEdit && plan.status !== 'completed' && plan.status !== 'abandoned' && (
        adding ? (
          <div className="mt-3">
            <SittingForm
              plan={plan}
              onSaved={() => { setAdding(false); onChanged(); }}
              onCancel={() => setAdding(false)}
            />
          </div>
        ) : p.completed + p.missed < p.totalSittings ? (
          <button
            onClick={() => setAdding(true)}
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 border border-primary-200 rounded-lg transition"
          >
            <Plus className="h-3.5 w-3.5" /> Record sitting {p.completed + p.missed + 1} of {p.totalSittings}
          </button>
        ) : (
          <p className="mt-3 text-[11px] text-neutral-500 text-center">
            All {p.totalSittings} planned sittings are recorded.
          </p>
        )
      )}

      {plan.status === 'abandoned' && plan.closureReason && (
        <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          Abandoned: {plan.closureReason}
        </p>
      )}

      {(plan.addenda || []).map((a, i) => (
        <div key={a._id || i} className="mt-2 rounded-lg bg-neutral-50 border border-neutral-200 p-2.5">
          <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wide">
            Addendum · {fmtDate(a.createdAt)}
          </p>
          <p className="text-xs text-neutral-700 mt-1">{a.note}</p>
        </div>
      ))}
    </div>
  );
}

export default function PatientTreatmentHistory({ patientId, canCreate = false }) {
  const [creating, setCreating] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);
  // One state object rather than three: it keeps the fetch out of a synchronous
  // setState inside the effect, which React flags as a cascading render, and it
  // makes the three outcomes mutually exclusive by construction.
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });

  useEffect(() => {
    if (!patientId) return undefined;
    let cancelled = false;

    getPatientTreatmentHistory(patientId)
      .then((res) => {
        if (!cancelled) setState({ status: 'ready', data: res.data, error: '' });
      })
      .catch((e) => {
        if (!cancelled) {
          setState({ status: 'error', data: null, error: e.message || 'Could not load treatment history' });
        }
      });

    // The modal can be closed mid-request; without this the response lands on an
    // unmounted component.
    return () => { cancelled = true; };
  }, [patientId, reloadKey]);

  const { status, data, error } = state;
  if (status === 'loading') return <div className="py-10"><Spinner /></div>;
  if (status === 'error') return <ErrorAlert message={error} />;

  const plans = data?.plans || [];
  const unlinked = data?.unlinkedVisits || [];

  if (plans.length === 0 && unlinked.length === 0) {
    return (
      <div className="py-4">
        <EmptyState
          icon={Stethoscope}
          title="No treatment recorded yet"
          message="Treatment plans and the sittings under them will appear here once a doctor records them."
        />
        {canCreate && !creating && (
          <div className="flex justify-center mt-4">
            <button
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition"
            >
              <Plus className="h-4 w-4" /> Start a treatment plan
            </button>
          </div>
        )}
        {creating && (
          <div className="mt-4">
            <PlanForm
              patientId={patientId}
              onSaved={() => { setCreating(false); reload(); }}
              onCancel={() => setCreating(false)}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-neutral-500">
          {plans.length} treatment plan{plans.length !== 1 ? 's' : ''}
          {unlinked.length > 0 ? ` · ${unlinked.length} other visit${unlinked.length !== 1 ? 's' : ''}` : ''}
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-600 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
          {canCreate && !creating && (
            <button
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition"
            >
              <Plus className="h-3.5 w-3.5" /> New plan
            </button>
          )}
        </div>
      </div>

      {creating && (
        <PlanForm
          patientId={patientId}
          onSaved={() => { setCreating(false); reload(); }}
          onCancel={() => setCreating(false)}
        />
      )}

      {plans.map((p) => (
        <PlanCard key={p._id} plan={p} onChanged={reload} canEdit={canCreate} />
      ))}

      {unlinked.length > 0 && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h4 className="font-semibold text-neutral-900 text-sm">Other visits</h4>
          <p className="text-xs text-neutral-500 mt-0.5 mb-3">
            Consultations not part of a treatment plan — one-off visits, or records made before plans were introduced.
          </p>
          <div className="space-y-2">
            {unlinked.map((s) => (
              <div key={s._id} className="rounded-xl border border-neutral-200 p-3.5">
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                  <p className="text-sm font-medium text-neutral-900">
                    {s.procedure || s.treatment || s.diagnosis || 'Consultation'}
                  </p>
                  <span className="text-xs text-neutral-500 shrink-0">{fmtDate(s.completedAt || s.createdAt)}</span>
                </div>
                <p className="text-xs text-neutral-500 mt-1 inline-flex items-center gap-1.5">
                  <Activity className="h-3 w-3" />
                  {s.doctor?.name || 'Unknown doctor'}
                  {s.diagnosis ? ` · ${s.diagnosis}` : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
