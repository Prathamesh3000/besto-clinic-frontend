import { useState, useEffect } from 'react';
import { Plus, Trash2, X, Save, AlertCircle } from 'lucide-react';
import { listDoctors, createTreatmentPlan, addSitting, recordComplaint, changeTreatmentPlanStatus } from '../api';

/**
 * Entry forms for the Treatment History tab.
 *
 * Rendered inline rather than as modals: this tab already lives inside the
 * Patient Details modal, and stacking a second one over it fights the focus
 * trap and reads as a dead end on small screens.
 */

const input = 'w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500';
const label = 'block text-xs font-medium text-neutral-600 mb-1';
const panel = 'rounded-2xl border border-primary-200 bg-primary-50/40 p-5 space-y-4';

function FormError({ message }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2">
      <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
      <p className="text-xs text-red-800">{message}</p>
    </div>
  );
}

/* ─── New treatment plan ─────────────────────────── */

export function PlanForm({ patientId, onSaved, onCancel }) {
  const [doctors, setDoctors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '', diagnosis: '', doctor: '', totalSittings: 1,
    estimatedCost: '', teeth: '', consentGiven: false, consentNotes: '',
  });
  const [steps, setSteps] = useState([{ sittingNumber: 1, description: '' }]);

  useEffect(() => {
    let cancelled = false;
    listDoctors({ limit: 100 })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data) ? res.data : res.data?.items || [];
        setDoctors(list);
      })
      .catch(() => { if (!cancelled) setDoctors([]); });
    return () => { cancelled = true; };
  }, []);

  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setError(''); };

  /** Keep one planned-step row per sitting, so the two cannot drift apart. */
  const setTotal = (raw) => {
    const n = Math.max(1, Math.min(100, Number(raw) || 1));
    set('totalSittings', n);
    setSteps((prev) => {
      const next = [...prev];
      while (next.length < n) next.push({ sittingNumber: next.length + 1, description: '' });
      return next.slice(0, n).map((s, i) => ({ ...s, sittingNumber: i + 1 }));
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Give the treatment a name, e.g. "Root canal, tooth 36"');
    if (!form.doctor) return setError('Choose the doctor responsible for this treatment');

    setSaving(true);
    setError('');
    try {
      // Teeth are typed as "36, 37" because a picker here would duplicate the
      // FDI chart that already exists on the consultation screen.
      const teeth = form.teeth
        .split(',')
        .map((t) => parseInt(t.trim(), 10))
        .filter((t) => Number.isFinite(t) && t >= 11 && t <= 85);

      const payload = {
        patient: patientId,
        doctor: form.doctor,
        title: form.title.trim(),
        totalSittings: Number(form.totalSittings),
        ...(form.diagnosis.trim() ? { diagnosis: form.diagnosis.trim() } : {}),
        ...(teeth.length ? { teeth } : {}),
        ...(form.estimatedCost !== '' ? { estimatedCost: Number(form.estimatedCost) } : {}),
      };

      const filled = steps.filter((s) => s.description.trim());
      if (filled.length) {
        payload.plannedSteps = filled.map((s) => ({
          sittingNumber: s.sittingNumber,
          description: s.description.trim(),
        }));
      }
      if (form.consentGiven) {
        payload.consent = {
          given: true,
          date: new Date().toISOString(),
          ...(form.consentNotes.trim() ? { notes: form.consentNotes.trim() } : {}),
        };
      }

      await createTreatmentPlan(payload);
      onSaved();
    } catch (err) {
      setError(err.message || 'Could not create the treatment plan');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={panel}>
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-neutral-900 text-sm">New treatment plan</h4>
        <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-white/70 text-neutral-500">
          <X className="h-4 w-4" />
        </button>
      </div>

      <FormError message={error} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className={label}>Main treatment *</label>
          <input value={form.title} onChange={(e) => set('title', e.target.value)}
            className={input} placeholder="Root canal, tooth 36" />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Diagnosis</label>
          <input value={form.diagnosis} onChange={(e) => set('diagnosis', e.target.value)}
            className={input} placeholder="Irreversible pulpitis" />
        </div>
        <div>
          <label className={label}>Doctor *</label>
          <select value={form.doctor} onChange={(e) => set('doctor', e.target.value)} className={input}>
            <option value="">Select doctor</option>
            {doctors.map((d) => (
              <option key={d._id || d.id} value={d._id || d.id}>
                {d.name}{d.specialization ? ` — ${d.specialization}` : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Total sittings required *</label>
          <input type="number" min="1" max="100" value={form.totalSittings}
            onChange={(e) => setTotal(e.target.value)} className={input} />
        </div>
        <div>
          <label className={label}>Estimated cost (₹)</label>
          <input type="number" min="0" value={form.estimatedCost}
            onChange={(e) => set('estimatedCost', e.target.value)} className={input} placeholder="8000" />
        </div>
        <div>
          <label className={label}>Teeth (FDI, comma separated)</label>
          <input value={form.teeth} onChange={(e) => set('teeth', e.target.value)}
            className={input} placeholder="36, 37" />
        </div>
      </div>

      <div>
        <label className={label}>What happens at each sitting</label>
        <div className="space-y-2">
          {steps.map((s, i) => (
            <div key={s.sittingNumber} className="flex items-center gap-2">
              <span className="text-xs font-semibold text-neutral-400 w-14 shrink-0">Sitting {s.sittingNumber}</span>
              <input
                value={s.description}
                onChange={(e) => setSteps((prev) => prev.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
                className={input}
                placeholder={i === 0 ? 'Access opening and pulp extirpation' : 'What is planned for this visit'}
              />
            </div>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-neutral-500">
          Optional, but this is what the record is measured against later — it cannot be rewritten once treatment starts.
        </p>
      </div>

      <div className="rounded-xl bg-white/70 border border-neutral-200 p-3">
        <label className="flex items-start gap-2 cursor-pointer">
          <input type="checkbox" checked={form.consentGiven}
            onChange={(e) => set('consentGiven', e.target.checked)} className="mt-0.5" />
          <span className="text-xs text-neutral-700">
            Treatment and costs explained to the patient, and consent given
          </span>
        </label>
        {form.consentGiven && (
          <input value={form.consentNotes} onChange={(e) => set('consentNotes', e.target.value)}
            className={`${input} mt-2`} placeholder="How consent was taken (optional)" />
        )}
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel}
          className="px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-white rounded-lg transition">
          Cancel
        </button>
        <button type="submit" disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg disabled:opacity-50 transition">
          <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Create plan'}
        </button>
      </div>
    </form>
  );
}

/* ─── Record one sitting ─────────────────────────── */

export function SittingForm({ plan, onSaved, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const next = (plan.progress?.completed || 0) + (plan.progress?.missed || 0) + 1;
  const planned = plan.plannedSteps?.find((s) => s.sittingNumber === next);

  const [form, setForm] = useState({
    attended: true,
    completed: false,
    procedure: planned?.description || '',
    notes: '',
    painLevel: '',
    nextStep: '',
    date: new Date().toISOString().slice(0, 10),
  });
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (form.attended && !form.procedure.trim()) {
      return setError('Record what was done at this sitting');
    }
    setSaving(true);
    setError('');
    try {
      await addSitting(plan._id, {
        patientAttended: form.attended,
        date: new Date(form.date).toISOString(),
        ...(form.attended ? { procedure: form.procedure.trim(), completed: form.completed } : {}),
        ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
        ...(form.nextStep.trim() ? { nextStep: form.nextStep.trim() } : {}),
        ...(form.painLevel !== '' ? { painLevel: Number(form.painLevel) } : {}),
      });
      onSaved();
    } catch (err) {
      setError(err.message || 'Could not record the sitting');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={panel}>
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-neutral-900 text-sm">
          Record sitting {next} of {plan.totalSittings}
        </h4>
        <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-white/70 text-neutral-500">
          <X className="h-4 w-4" />
        </button>
      </div>

      <FormError message={error} />

      <div className="flex gap-2">
        <button type="button" onClick={() => set('attended', true)}
          className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg border transition ${
            form.attended ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-neutral-600 border-neutral-300'}`}>
          Patient attended
        </button>
        <button type="button" onClick={() => set('attended', false)}
          className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg border transition ${
            !form.attended ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-neutral-600 border-neutral-300'}`}>
          Did not attend
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={label}>Date</label>
          <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} className={input} />
        </div>
        {form.attended && (
          <div>
            <label className={label}>Pain reported (0–10)</label>
            <input type="number" min="0" max="10" value={form.painLevel}
              onChange={(e) => set('painLevel', e.target.value)} className={input} placeholder="e.g. 4" />
          </div>
        )}
      </div>

      {form.attended && (
        <div className="rounded-xl bg-white/70 border border-neutral-200 p-3">
          <p className={label}>Is this sitting finished?</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => set('completed', true)}
              className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg border transition ${
                form.completed ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-neutral-600 border-neutral-300'}`}>
              Done
            </button>
            <button type="button" onClick={() => set('completed', false)}
              className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg border transition ${
                !form.completed ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-neutral-600 border-neutral-300'}`}>
              Still in progress
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-500">
            Only sittings marked done count towards the plan&apos;s progress. You can change this later.
          </p>
        </div>
      )}

      {form.attended && (
        <>
          <div>
            <label className={label}>Procedure done *</label>
            <input value={form.procedure} onChange={(e) => set('procedure', e.target.value)}
              className={input} placeholder={planned?.description || 'What was done at this visit'} />
            {planned && (
              <p className="mt-1 text-[11px] text-neutral-500">Planned: {planned.description}</p>
            )}
          </div>
          <div>
            <label className={label}>Doctor&apos;s notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)}
              className={input} placeholder="Observations, materials, anything relevant" />
          </div>
          <div>
            <label className={label}>Next step planned</label>
            <input value={form.nextStep} onChange={(e) => set('nextStep', e.target.value)}
              className={input} placeholder="Review in one week" />
          </div>
        </>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel}
          className="px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-white rounded-lg transition">
          Cancel
        </button>
        <button type="submit" disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg disabled:opacity-50 transition">
          <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Record sitting'}
        </button>
      </div>
    </form>
  );
}

/* ─── Record a complaint on a sitting ────────────── */

export function ComplaintForm({ sitting, onSaved, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    painLevel: '', symptoms: '', followUpAction: 'reexamination', actionNotes: '',
  });
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (form.painLevel === '') return setError('Record the pain level the patient reported');
    if (!form.symptoms.trim()) return setError('Describe what the patient is reporting');

    setSaving(true);
    setError('');
    try {
      await recordComplaint(sitting._id, {
        painLevel: Number(form.painLevel),
        symptoms: form.symptoms.trim(),
        followUpAction: form.followUpAction,
        ...(form.actionNotes.trim() ? { actionNotes: form.actionNotes.trim() } : {}),
      });
      onSaved();
    } catch (err) {
      setError(err.message || 'Could not record the complaint');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-red-200 bg-red-50/50 p-4 space-y-3 mt-2">
      <div className="flex items-center justify-between">
        <h5 className="font-semibold text-red-900 text-xs uppercase tracking-wide">
          Patient still reporting pain
        </h5>
        <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-white/70 text-neutral-500">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <FormError message={error} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={label}>Pain level (0–10) *</label>
          <input type="number" min="0" max="10" value={form.painLevel}
            onChange={(e) => set('painLevel', e.target.value)} className={input} />
        </div>
        <div>
          <label className={label}>Action taken</label>
          <select value={form.followUpAction} onChange={(e) => set('followUpAction', e.target.value)} className={input}>
            <option value="reexamination">Re-examination</option>
            <option value="extra_sitting">Extra sitting</option>
            <option value="medication">Medication</option>
            <option value="referral">Referral</option>
            <option value="none">No action</option>
          </select>
        </div>
      </div>

      <div>
        <label className={label}>What the patient reports *</label>
        <textarea rows={2} value={form.symptoms} onChange={(e) => set('symptoms', e.target.value)}
          className={input} placeholder="Persistent throbbing pain at night, sensitive to pressure" />
      </div>
      <div>
        <label className={label}>Notes on the action</label>
        <input value={form.actionNotes} onChange={(e) => set('actionNotes', e.target.value)}
          className={input} placeholder="Review in 3 days" />
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel}
          className="px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-white rounded-lg transition">
          Cancel
        </button>
        <button type="submit" disabled={saving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 transition">
          <Plus className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Record complaint'}
        </button>
      </div>
    </form>
  );
}

/* ─── Change the status of a treatment ───────────── */

/**
 * Abandoning a treatment demands a reason; completing one does not.
 *
 * That asymmetry is the point. "Patient stopped attending after sitting 3" is
 * the sentence the clinic needs on record months later, and asking for it at
 * the moment of closure is the only time anyone actually knows it.
 */
export function StatusForm({ plan, onSaved, onCancel }) {
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const p = plan.progress || {};
  const unfinished = (p.remaining ?? 0) > 0;

  const OPTIONS = [
    { value: 'in_progress', label: 'In progress', hint: 'Treatment is under way' },
    { value: 'completed', label: 'Completed', hint: 'All treatment is finished' },
    { value: 'abandoned', label: 'Abandoned', hint: 'Stopped before finishing' },
  ].filter((o) => o.value !== plan.status);

  const submit = async (e) => {
    e.preventDefault();
    if (!status) return setError('Choose the new status');
    if (status === 'abandoned' && !reason.trim()) {
      return setError('Give the reason this treatment was stopped — it is what the record is for');
    }
    setSaving(true);
    setError('');
    try {
      await changeTreatmentPlanStatus(plan._id, {
        status,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      onSaved();
    } catch (err) {
      setError(err.message || 'Could not change the status');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-neutral-300 bg-white p-4 space-y-3 mt-3">
      <div className="flex items-center justify-between">
        <h5 className="font-semibold text-neutral-900 text-xs uppercase tracking-wide">Change treatment status</h5>
        <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-neutral-100 text-neutral-500">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <FormError message={error} />

      <div className="space-y-1.5">
        {OPTIONS.map((o) => (
          <label key={o.value}
            className={`flex items-start gap-2.5 rounded-lg border p-2.5 cursor-pointer transition ${
              status === o.value ? 'border-primary-400 bg-primary-50/60' : 'border-neutral-200 hover:bg-neutral-50'}`}>
            <input type="radio" name="status" value={o.value} checked={status === o.value}
              onChange={() => { setStatus(o.value); setError(''); }} className="mt-0.5" />
            <span>
              <span className="block text-xs font-semibold text-neutral-800">{o.label}</span>
              <span className="block text-[11px] text-neutral-500">{o.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {status === 'completed' && unfinished && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2">
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-900/80">
            {p.remaining} of {p.totalSittings} sittings are not marked done. Completing anyway is recorded as it stands.
          </p>
        </div>
      )}

      {status && (
        <div>
          <label className={label}>
            Reason {status === 'abandoned' ? '*' : '(optional)'}
          </label>
          <textarea rows={2} value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }}
            className={input}
            placeholder={status === 'abandoned'
              ? 'Patient stopped attending after sitting 3'
              : 'Anything worth noting about closing this treatment'} />
        </div>
      )}

      {status === 'completed' && (
        <p className="text-[11px] text-neutral-500">
          A completed treatment cannot change status again — corrections become addenda.
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel}
          className="px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg transition">
          Cancel
        </button>
        <button type="submit" disabled={saving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-lg disabled:opacity-50 transition">
          <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Change status'}
        </button>
      </div>
    </form>
  );
}

export default { PlanForm, SittingForm, ComplaintForm, StatusForm };
