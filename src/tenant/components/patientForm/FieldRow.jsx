import { useState } from 'react';
import { ChevronUp, ChevronDown, Lock, Trash2, Plus, X, Settings2 } from 'lucide-react';
import { inputCls, labelCls, CUSTOM_TYPES, slugify } from './formUtils';

function Toggle({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${checked ? 'bg-primary-600' : 'bg-neutral-300'}`}
    >
      <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
    </button>
  );
}

const typeLabel = (f) => (CUSTOM_TYPES.find((t) => t.value === f.type)?.label || f.type);

/** One row of the builder field list. */
export default function FieldRow({ field, index, count, onChange, onMove, onRemove, error }) {
  const [open, setOpen] = useState(false);
  const hasOptions = field.type === 'radio' || field.type === 'select';
  const customSelect = !field.builtIn && field.type === 'select';
  const options = field.options || [];

  const setOption = (i, patch) =>
    onChange({ options: options.map((o, j) => (j === i ? { ...o, ...patch } : o)) });
  const addOption = () => {
    const n = options.length + 1;
    onChange({ options: [...options, { value: `option_${n}`, label: `Option ${n}` }] });
  };
  const removeOption = (i) => onChange({ options: options.filter((_, j) => j !== i) });

  // Custom option values follow the label so stored answers stay readable.
  const relabelCustomOption = (i, label) => {
    const taken = new Set(options.filter((_, j) => j !== i).map((o) => o.value));
    let value = slugify(label) || `option_${i + 1}`;
    while (taken.has(value)) value += '_';
    setOption(i, { label, value });
  };

  return (
    <li className={`rounded-xl border bg-white ${error ? 'border-red-300' : 'border-neutral-200'} ${field.enabled ? '' : 'bg-neutral-50'}`}>
      <div className="flex items-center gap-2 p-3">
        <div className="flex flex-col">
          <button type="button" aria-label={`Move ${field.label} up`} disabled={index === 0} onClick={() => onMove(-1)}
            className="p-0.5 text-neutral-400 hover:text-neutral-700 disabled:opacity-25">
            <ChevronUp className="h-4 w-4" />
          </button>
          <button type="button" aria-label={`Move ${field.label} down`} disabled={index === count - 1} onClick={() => onMove(1)}
            className="p-0.5 text-neutral-400 hover:text-neutral-700 disabled:opacity-25">
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 min-w-0">
          <label className="sr-only" htmlFor={`lbl-${field.key}`}>Label for {field.key}</label>
          <input
            id={`lbl-${field.key}`}
            value={field.label}
            maxLength={80}
            onChange={(e) => onChange({ label: e.target.value })}
            className="w-full bg-transparent text-sm font-medium text-neutral-900 border-b border-transparent hover:border-neutral-200 focus:border-primary-300 outline-none py-0.5"
          />
          <p className="text-[11px] text-neutral-400 mt-0.5 flex items-center gap-1">
            {field.locked && <Lock className="h-3 w-3" aria-label="Locked" />}
            {field.builtIn ? field.type : `Custom - ${typeLabel(field)}`}
          </p>
        </div>

        <label className="flex items-center gap-1.5 text-xs text-neutral-500">
          Show
          <Toggle checked={field.enabled} disabled={field.locked} label={`Show ${field.label}`} onChange={(v) => onChange({ enabled: v })} />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-neutral-500">
          Required
          <Toggle
            checked={field.required}
            disabled={field.locked || !field.enabled}
            label={`${field.label} required`}
            onChange={(v) => onChange({ required: v })}
          />
        </label>

        {(hasOptions) && (
          <button type="button" aria-label={`Edit options of ${field.label}`} aria-expanded={open} onClick={() => setOpen(!open)}
            className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700">
            <Settings2 className="h-4 w-4" />
          </button>
        )}
        {!field.builtIn && (
          <button type="button" aria-label={`Delete ${field.label}`} onClick={onRemove}
            className="p-1.5 rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {error && <p role="alert" className="px-3 pb-2 text-xs text-red-600">{error}</p>}

      {open && hasOptions && (
        <div className="border-t border-neutral-100 px-3 py-3 space-y-2">
          <span className={labelCls}>Options</span>
          {options.map((o, i) => (
            <div key={`${o.value}-${i}`} className="flex items-center gap-2">
              <input
                aria-label={`Option ${i + 1} label`}
                value={o.label}
                maxLength={60}
                onChange={(e) => (customSelect ? relabelCustomOption(i, e.target.value) : setOption(i, { label: e.target.value }))}
                className={`${inputCls} !py-1.5`}
              />
              {customSelect && (
                <button type="button" aria-label={`Remove option ${i + 1}`} disabled={options.length <= 1} onClick={() => removeOption(i)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          {customSelect && (
            <button type="button" onClick={addOption} className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700">
              <Plus className="h-3.5 w-3.5" /> Add option
            </button>
          )}
          {!customSelect && <p className="text-[11px] text-neutral-400">Built-in options can be renamed; their stored values stay the same.</p>}
        </div>
      )}
    </li>
  );
}
