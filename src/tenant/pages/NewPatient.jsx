import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, UserCheck, UserPlus, AlertTriangle } from 'lucide-react';
import { Spinner, ErrorAlert } from '../../platform/components/shared';
import { getPatientForm, submitPatientRegistration } from '../api';
import { useToast } from '../ToastContext';
import DynamicForm from '../components/patientForm/DynamicForm';
import {
  cardCls, btnPrimary, btnGhost, validateRegistration, buildSubmission, sortedFields,
} from '../components/patientForm/formUtils';

export default function NewPatient() {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [answers, setAnswers] = useState({});
  const [signature, setSignature] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const topRef = useRef(null);

  const loadForm = useCallback(() => {
    setLoading(true);
    setLoadError('');
    getPatientForm()
      .then((res) => setForm(res.data || res))
      .catch((err) => setLoadError(err.message || 'Failed to load the registration form'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadForm(); }, [loadForm]);

  const reset = () => {
    setAnswers({});
    setSignature('');
    setErrors({});
    setServerError('');
    setResult(null);
    loadForm(); // pick up any form edits made since the last patient
  };

  const handleAnswer = (key, value) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    if (errors[key]) setErrors((e) => { const n = { ...e }; delete n[key]; return n; });
  };

  const handleSignature = (value) => {
    setSignature(value);
    if (errors.signature) setErrors((e) => { const n = { ...e }; delete n.signature; return n; });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const found = validateRegistration(form.fields, answers, signature);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = sortedFields(form.fields).find((f) => found[f.key]);
      document.getElementById(`np-${first?.key}`)?.focus?.();
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitPatientRegistration(buildSubmission(form, answers, signature));
      const data = res.data || res;
      setResult(data);
      showToast({
        type: 'success',
        message: data.isExistingPatient ? 'Existing patient found - visit recorded' : 'Patient registered',
      });
      topRef.current?.scrollIntoView?.({ behavior: 'smooth' });
    } catch (err) {
      const details = Array.isArray(err.errors)
        ? err.errors.map((x) => (typeof x === 'string' ? x : x.message)).filter(Boolean)
        : [];
      setServerError([err.message || 'Registration failed', ...details.filter((d) => d !== err.message)].join(' - '));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !form) return <Spinner />;
  if (loadError && !form) {
    return (
      <div className="max-w-2xl mx-auto w-full space-y-4">
        <ErrorAlert message={loadError} />
        <button type="button" className={btnGhost} onClick={loadForm}>Retry</button>
      </div>
    );
  }

  if (result) {
    const existing = Boolean(result.isExistingPatient);
    return (
      <div ref={topRef} className="max-w-xl mx-auto w-full animate-[fadeUp_0.4s_ease-out_both]">
        <div className={`${cardCls} p-8 text-center`} role="status">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${existing ? 'bg-amber-50' : 'bg-secondary-50'}`}>
            {existing ? <UserCheck className="h-8 w-8 text-amber-600" /> : <CheckCircle2 className="h-8 w-8 text-secondary-600" />}
          </div>
          <h1 className="text-xl font-semibold font-display text-neutral-900">
            {existing ? 'Existing patient found - visit recorded' : 'Patient registered'}
          </h1>
          <p className="text-sm text-neutral-500 mt-2">
            {existing
              ? 'This patient was already in your records. A new registration visit has been added.'
              : 'The registration has been saved.'}
          </p>
          {result.patientCode && (
            <div className="mt-5 inline-block px-5 py-3 bg-primary-50 rounded-xl">
              <p className="text-[11px] font-semibold text-primary-500 uppercase tracking-wide">Patient ID</p>
              <p className="text-xl font-mono font-bold text-primary-700 tracking-wider">{result.patientCode}</p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-7">
            <button type="button" onClick={reset} className={`${btnPrimary} flex items-center justify-center gap-1.5`}>
              <UserPlus className="h-4 w-4" /> Register another
            </button>
            <Link to="/clinic/patients" className={`${btnGhost} text-center`}>View patients</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={topRef} className="max-w-2xl mx-auto w-full space-y-6">
      <div className="animate-[fadeUp_0.4s_ease-out_both]">
        <h1 className="text-2xl font-semibold font-display text-neutral-900">{form.title || 'New Patient Registration'}</h1>
        <p className="text-sm text-neutral-500 mt-1">Fill in the details with the patient, then capture their signature.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className={`${cardCls} p-6 space-y-6 animate-[fadeUp_0.4s_ease-out_both]`} style={{ animationDelay: '50ms' }}>
        {serverError && (
          <div role="alert" className="flex gap-3 bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm border border-red-100">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="text-sm text-red-600">Please correct the highlighted fields.</p>
        )}

        <DynamicForm
          form={form}
          idPrefix="np"
          answers={answers}
          signature={signature}
          errors={errors}
          disabled={submitting}
          onAnswer={handleAnswer}
          onSignature={handleSignature}
        />

        <div className="flex justify-end gap-3 pt-2 border-t border-neutral-100">
          <button type="button" className={btnGhost} disabled={submitting} onClick={reset}>Clear form</button>
          <button type="submit" className={btnPrimary} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Register patient'}
          </button>
        </div>
      </form>
    </div>
  );
}
