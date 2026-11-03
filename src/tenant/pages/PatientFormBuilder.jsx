import { useState, useEffect, useMemo, useCallback } from 'react';
import { Save, Undo2, Plus, AlertTriangle, Eye } from 'lucide-react';
import { Spinner, ErrorAlert } from '../../platform/components/shared';
import {
  getPatientForm, updatePatientForm, regeneratePatientFormQr, togglePatientFormQr, getClinicSettings,
} from '../api';
import { useToast } from '../ToastContext';
import DynamicForm from '../components/patientForm/DynamicForm';
import FieldRow from '../components/patientForm/FieldRow';
import QrPanel from '../components/patientForm/QrPanel';
import {
  cardCls, btnPrimary, btnGhost, inputCls, labelCls, CUSTOM_TYPES, MAX_FIELDS, sortedFields, slugify,
} from '../components/patientForm/formUtils';

/** Normalise config so `order` is always 0..n-1 in list order. */
const normalise = (cfg) => ({
  ...cfg,
  fields: sortedFields(cfg.fields).map((f, i) => ({ ...f, order: i })),
});

/** The editable part of the config (qr/version are server-managed). */
const editable = (cfg) => ({ title: cfg.title, consentText: cfg.consentText, fields: cfg.fields });

/** Turn an API validation payload into { general: [..], byKey: {..} }. */
function parseServerErrors(err) {
  const general = [];
  const byKey = {};
  const list = Array.isArray(err?.errors) ? err.errors : err?.errors ? Object.entries(err.errors).map(([k, v]) => ({ field: k, message: v })) : [];
  for (const e of list) {
    const msg = typeof e === 'string' ? e : e.message || JSON.stringify(e);
    const key = typeof e === 'object' ? (e.field || e.key || e.path) : null;
    const match = key && String(key).match(/custom_[a-z0-9_]+|name|phone|age|gender|address|referralSource|chiefComplaint|signature/);
    if (match) byKey[match[0]] = msg; else general.push(msg);
  }
  return { general, byKey };
}

export default function PatientFormBuilder() {
  const { showToast } = useToast();
  const [draft, setDraft] = useState(null);
  const [saved, setSaved] = useState(null);   // last server copy (editable part, serialised)
  const [qr, setQr] = useState(null);
  const [version, setVersion] = useState(null);
  const [clinic, setClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [qrBusy, setQrBusy] = useState(false);
  const [saveErrors, setSaveErrors] = useState({ general: [], byKey: {} });
  const [previewAnswers, setPreviewAnswers] = useState({});
  const [previewSig, setPreviewSig] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState('text');

  const applyServer = useCallback((cfg) => {
    const n = normalise(cfg);
    setDraft(editable(n));
    setSaved(JSON.stringify(editable(n)));
    setQr(n.qr || null);
    setVersion(n.version ?? null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([getPatientForm(), getClinicSettings()]).then(([f, c]) => {
      if (cancelled) return;
      if (f.status === 'fulfilled') applyServer(f.value.data || f.value);
      else setLoadError(f.reason?.message || 'Failed to load the patient form');
      if (c.status === 'fulfilled') setClinic(c.value.data || c.value);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [applyServer]);

  const dirty = useMemo(() => draft && saved !== JSON.stringify(draft), [draft, saved]);

  // Warn before closing/reloading the tab with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const patch = (p) => setDraft((d) => ({ ...d, ...p }));
  const patchField = (key, p) =>
    setDraft((d) => ({ ...d, fields: d.fields.map((f) => (f.key === key ? { ...f, ...p } : f)) }));
  const moveField = (idx, dir) =>
    setDraft((d) => {
      const arr = [...d.fields];
      const j = idx + dir;
      if (j < 0 || j >= arr.length) return d;
      [arr[idx], arr[j]] = [arr[j], arr[idx]];
      return { ...d, fields: arr.map((f, i) => ({ ...f, order: i })) };
    });
  const removeField = (key) =>
    setDraft((d) => ({ ...d, fields: d.fields.filter((f) => f.key !== key).map((f, i) => ({ ...f, order: i })) }));

  const addCustom = () => {
    const label = newLabel.trim();
    if (!label || draft.fields.length >= MAX_FIELDS) return;
    const base = `custom_${slugify(label) || 'field'}`;
    const keys = new Set(draft.fields.map((f) => f.key));
    let key = base;
    for (let i = 2; keys.has(key); i += 1) key = `${base}_${i}`;
    const field = { key, label, type: newType, builtIn: false, locked: false, enabled: true, required: false, order: draft.fields.length };
    if (newType === 'select') field.options = [{ value: 'option_1', label: 'Option 1' }, { value: 'option_2', label: 'Option 2' }];
    setDraft((d) => ({ ...d, fields: [...d.fields, field] }));
    setNewLabel('');
  };

  const clientProblems = useMemo(() => {
    const byKey = {};
    for (const f of draft?.fields || []) {
      if (!f.label.trim()) byKey[f.key] = 'Label cannot be empty';
      else if (f.type === 'select' && !f.builtIn && (f.options || []).some((o) => !o.label.trim())) byKey[f.key] = 'Options cannot be empty';
    }
    return byKey;
  }, [draft]);

  const handleSave = async () => {
    if (Object.keys(clientProblems).length) {
      setSaveErrors({ general: ['Fix the highlighted fields before saving.'], byKey: clientProblems });
      return;
    }
    setSaving(true);
    setSaveErrors({ general: [], byKey: {} });
    try {
      const res = await updatePatientForm({
        ...draft,
        title: draft.title.trim(),
        fields: draft.fields.map((f, i) => ({ ...f, label: f.label.trim(), order: i })),
      });
      const cfg = res.data || res;
      if (cfg?.fields) applyServer({ ...cfg, qr: cfg.qr || qr });
      else { setSaved(JSON.stringify(draft)); }
      showToast({ type: 'success', message: 'Patient form saved' });
    } catch (err) {
      const parsed = parseServerErrors(err);
      if (!parsed.general.length && !Object.keys(parsed.byKey).length) parsed.general.push(err.message || 'Failed to save');
      else if (err.message && !parsed.general.includes(err.message)) parsed.general.unshift(err.message);
      setSaveErrors(parsed);
    } finally {
      setSaving(false);
    }
  };

  const qrAction = async (fn, okMsg) => {
    setQrBusy(true);
    try {
      const res = await fn();
      const d = res.data || res;
      const nextQr = d.qr || (d.token !== undefined || d.enabled !== undefined ? d : null);
      if (nextQr) setQr((prev) => ({ ...prev, ...nextQr }));
      showToast({ type: 'success', message: okMsg });
    } catch (err) {
      showToast({ type: 'error', message: err.message || 'QR update failed' });
    } finally {
      setQrBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (loadError) return <div className="max-w-[1280px] mx-auto w-full"><ErrorAlert message={loadError} /></div>;

  const atLimit = draft.fields.length >= MAX_FIELDS;

  return (
    <div className="max-w-[1280px] mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-[fadeUp_0.4s_ease-out_both]">
        <div>
          <h1 className="text-2xl font-semibold font-display text-neutral-900">Patient Form</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Customise the New Patient Registration form used by reception and the registration QR
            {version != null && <span className="text-neutral-400"> - version {version}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {dirty && <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">Unsaved changes</span>}
          <button type="button" className={`${btnGhost} flex items-center gap-1.5`} disabled={!dirty || saving}
            onClick={() => { setDraft(JSON.parse(saved)); setSaveErrors({ general: [], byKey: {} }); }}>
            <Undo2 className="h-4 w-4" /> Discard
          </button>
          <button type="button" className={`${btnPrimary} flex items-center gap-1.5`} disabled={!dirty || saving} onClick={handleSave}>
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>

      {saveErrors.general.length > 0 && (
        <div role="alert" className="flex gap-3 bg-red-50 text-red-700 px-5 py-4 rounded-2xl text-sm border border-red-100">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <ul className="space-y-0.5">{saveErrors.general.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-[fadeUp_0.4s_ease-out_both]" style={{ animationDelay: '50ms' }}>
        <div className="lg:col-span-2 space-y-6">
          <div className={`${cardCls} p-5 space-y-4`}>
            <div>
              <label htmlFor="pf-title" className={labelCls}>Form title</label>
              <input id="pf-title" className={inputCls} maxLength={100} value={draft.title} onChange={(e) => patch({ title: e.target.value })} />
            </div>
            <div>
              <label htmlFor="pf-consent" className={labelCls}>Consent text (shown above the signature)</label>
              <textarea id="pf-consent" rows={3} maxLength={1000} className={inputCls} value={draft.consentText || ''} onChange={(e) => patch({ consentText: e.target.value })} />
            </div>
          </div>

          <div className={`${cardCls} p-5`}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold font-display text-neutral-900">Fields</h2>
              <span className="text-xs text-neutral-400">{draft.fields.length}/{MAX_FIELDS}</span>
            </div>
            <ul className="space-y-2">
              {draft.fields.map((f, i) => (
                <FieldRow
                  key={f.key}
                  field={f}
                  index={i}
                  count={draft.fields.length}
                  error={saveErrors.byKey[f.key]}
                  onChange={(p) => patchField(f.key, p)}
                  onMove={(dir) => moveField(i, dir)}
                  onRemove={() => removeField(f.key)}
                />
              ))}
            </ul>

            <div className="mt-4 pt-4 border-t border-neutral-100">
              <span className={labelCls}>Add a custom field</span>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  aria-label="New field label"
                  className={inputCls}
                  placeholder="e.g. Allergies"
                  maxLength={80}
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }}
                />
                <select aria-label="New field type" className={`${inputCls} sm:w-44`} value={newType} onChange={(e) => setNewType(e.target.value)}>
                  {CUSTOM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                <button type="button" onClick={addCustom} disabled={!newLabel.trim() || atLimit} className={`${btnGhost} flex items-center justify-center gap-1.5 shrink-0`}>
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
              {atLimit && <p className="text-xs text-amber-600 mt-1.5">Maximum of {MAX_FIELDS} fields reached.</p>}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <QrPanel
            clinic={clinic}
            qr={qr}
            busy={qrBusy}
            onToggle={(enabled) => qrAction(() => togglePatientFormQr(enabled), enabled ? 'QR registration enabled' : 'QR registration disabled')}
            onRegenerate={() => qrAction(regeneratePatientFormQr, 'New QR generated. Replace printed copies.')}
          />

          <div className={`${cardCls} p-5`}>
            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 rounded-lg bg-secondary-50"><Eye className="h-4 w-4 text-secondary-600" /></div>
              <h3 className="font-semibold font-display text-neutral-900 text-sm">Live preview</h3>
            </div>
            <h4 className="text-base font-semibold font-display text-neutral-900 mb-4">{draft.title || 'New Patient Registration'}</h4>
            <DynamicForm
              form={draft}
              idPrefix="preview"
              answers={previewAnswers}
              signature={previewSig}
              onAnswer={(k, v) => setPreviewAnswers((a) => ({ ...a, [k]: v }))}
              onSignature={setPreviewSig}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
