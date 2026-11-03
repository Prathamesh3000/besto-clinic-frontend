import SignaturePad from './SignaturePad';
import { inputCls, labelCls, sortedFields } from './formUtils';

function FieldShell({ field, id, error, children }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {field.label}
        {field.required && <span className="text-red-500 ml-0.5" aria-hidden="true">*</span>}
        {field.required && <span className="sr-only"> (required)</span>}
      </label>
      {children}
      {error && <p id={`${id}-err`} role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

function FieldInput({ field, id, value, onChange, error, disabled }) {
  const common = {
    id,
    disabled,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-err` : undefined,
    className: `${inputCls} ${error ? 'border-red-300' : ''}`,
  };
  switch (field.type) {
    case 'textarea':
      return <textarea {...common} rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'phone':
      return <input {...common} type="tel" inputMode="tel" maxLength={15} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'number':
      return (
        <input
          {...common}
          type="number"
          inputMode="numeric"
          min={0}
          max={field.key === 'age' ? 120 : undefined}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'select':
      return (
        <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">Select...</option>
          {(field.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    default:
      return <input {...common} type="text" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }
}

/**
 * Renders a FormConfig. Used by the builder preview and the reception page.
 * Purely presentational: parent owns answers/signature state and submit button.
 */
export default function DynamicForm({
  form, answers, signature, errors = {}, disabled = false, idPrefix = 'pf',
  onAnswer, onSignature,
}) {
  const fields = sortedFields(form?.fields).filter((f) => f.enabled);

  return (
    <div className="space-y-5">
      {fields.map((f) => {
        const id = `${idPrefix}-${f.key}`;
        const error = errors[f.key];

        if (f.type === 'radio') {
          return (
            <fieldset key={f.key} aria-describedby={error ? `${id}-err` : undefined}>
              <legend className={labelCls}>
                {f.label}
                {f.required && <span className="text-red-500 ml-0.5" aria-hidden="true">*</span>}
                {f.required && <span className="sr-only"> (required)</span>}
              </legend>
              <div className="flex flex-wrap gap-2">
                {(f.options || []).map((o) => {
                  const checked = answers[f.key] === o.value;
                  return (
                    <label
                      key={o.value}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-sm cursor-pointer select-none transition-all focus-within:ring-2 focus-within:ring-primary-200 ${
                        checked ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                      } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      <input
                        type="radio"
                        name={id}
                        value={o.value}
                        checked={checked}
                        disabled={disabled}
                        onChange={() => onAnswer(f.key, o.value)}
                        className="sr-only"
                      />
                      {o.label}
                    </label>
                  );
                })}
              </div>
              {error && <p id={`${id}-err`} role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
            </fieldset>
          );
        }

        if (f.type === 'checkbox') {
          return (
            <div key={f.key}>
              <label className="flex items-start gap-2.5 text-sm text-neutral-700 cursor-pointer">
                <input
                  id={id}
                  type="checkbox"
                  checked={Boolean(answers[f.key])}
                  disabled={disabled}
                  aria-invalid={error ? true : undefined}
                  onChange={(e) => onAnswer(f.key, e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-200"
                />
                <span>
                  {f.label}
                  {f.required && <span className="text-red-500 ml-0.5" aria-hidden="true">*</span>}
                </span>
              </label>
              {error && <p role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
            </div>
          );
        }

        if (f.type === 'signature') {
          return (
            <div key={f.key}>
              <label htmlFor={id} className={labelCls}>
                {f.label}
                {f.required && <span className="text-red-500 ml-0.5" aria-hidden="true">*</span>}
              </label>
              {form.consentText && (
                <p className="text-xs text-neutral-500 leading-relaxed mb-2 bg-neutral-50 border border-neutral-100 rounded-xl p-3">
                  {form.consentText}
                </p>
              )}
              <SignaturePad id={id} value={signature} onChange={onSignature} disabled={disabled} invalid={Boolean(error)} />
              {error && <p role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
            </div>
          );
        }

        return (
          <FieldShell key={f.key} field={f} id={id} error={error}>
            <FieldInput
              field={f}
              id={id}
              value={answers[f.key]}
              error={error}
              disabled={disabled}
              onChange={(v) => onAnswer(f.key, v)}
            />
          </FieldShell>
        );
      })}

      {/* Consent shown standalone when the signature field is disabled */}
      {form?.consentText && !fields.some((f) => f.type === 'signature') && (
        <p className="text-xs text-neutral-500 leading-relaxed bg-neutral-50 border border-neutral-100 rounded-xl p-3">
          {form.consentText}
        </p>
      )}
    </div>
  );
}
