import { useState, useEffect, useMemo } from 'react';
import { ArrowUp, ArrowDown, GripVertical } from 'lucide-react';
import { Drawer } from '../../../platform/components/shared';
import { updateDashboardConfig, resetDashboardConfig } from '../../api';
import { useToast } from '../../ToastContext';

const sig = (list) => list.map((w) => `${w.key}:${w.visible ? 1 : 0}`).join('|');

/**
 * Right-side drawer to show/hide and reorder dashboard widgets.
 * `widgets` = [{key,label,description,visible}] in display order.
 * `onSaved(widgets)` receives the server's saved layout.
 */
export default function DashboardCustomizer({ open, onClose, widgets, onSaved }) {
  const { showToast } = useToast();
  const [draft, setDraft] = useState(widgets);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [dragKey, setDragKey] = useState(null);

  // Re-seed the draft each time the drawer opens.
  useEffect(() => {
    if (open) { setDraft(widgets); setError(''); setConfirmReset(false); }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = useMemo(() => sig(draft) !== sig(widgets), [draft, widgets]);
  const anyVisible = draft.some((w) => w.visible);

  const toggle = (key) => setDraft((d) => d.map((w) => (w.key === key ? { ...w, visible: !w.visible } : w)));
  const move = (from, to) => setDraft((d) => {
    if (to < 0 || to >= d.length || from === to) return d;
    const next = [...d];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
  });

  const finish = (res, message) => {
    const saved = res?.data?.widgets;
    if (Array.isArray(saved)) onSaved(saved);
    showToast({ type: 'success', message });
    onClose();
  };

  const handleSave = async () => {
    if (!dirty || !anyVisible || busy) return;
    setBusy(true); setError('');
    try {
      const res = await updateDashboardConfig(draft.map(({ key, visible }) => ({ key, visible })));
      finish(res, 'Dashboard layout saved');
    } catch (e) {
      setError(e?.message || 'Could not save the layout');
    } finally { setBusy(false); }
  };

  const handleReset = async () => {
    setBusy(true); setError('');
    try {
      const res = await resetDashboardConfig();
      finish(res, 'Dashboard layout reset to default');
    } catch (e) {
      setError(e?.message || 'Could not reset the layout');
      setConfirmReset(false);
    } finally { setBusy(false); }
  };

  return (
    <Drawer open={open} onClose={onClose} title="Customize dashboard">
      <div className="flex flex-col min-h-full">
        <p className="px-4 sm:px-6 pt-4 text-sm text-neutral-600">
          Choose which widgets appear on the clinic dashboard and in what order. This applies to everyone in your clinic.
        </p>

        <ul className="flex-1 px-4 sm:px-6 py-4 space-y-2">
          {draft.map((w, i) => (
            <li
              key={w.key}
              draggable
              onDragStart={() => setDragKey(w.key)}
              onDragEnd={() => setDragKey(null)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragKey) move(draft.findIndex((x) => x.key === dragKey), i); setDragKey(null); }}
              className={`flex items-center gap-2 sm:gap-3 p-3 rounded-lg border bg-white ${
                w.visible ? 'border-neutral-200' : 'border-neutral-200 bg-neutral-50'
              } ${dragKey === w.key ? 'opacity-50' : ''}`}
            >
              <GripVertical className="h-4 w-4 text-neutral-300 shrink-0 hidden sm:block cursor-grab" aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${w.visible ? 'text-neutral-900' : 'text-neutral-500'}`}>{w.label}</p>
                {w.description && <p className="text-xs text-neutral-500 mt-0.5">{w.description}</p>}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                  aria-label={`Move ${w.label} up`}
                  className="h-9 w-9 flex items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === draft.length - 1}
                  aria-label={`Move ${w.label} down`}
                  className="h-9 w-9 flex items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={w.visible}
                  aria-label={`Show ${w.label}`}
                  onClick={() => toggle(w.key)}
                  className={`ml-1 relative h-6 w-11 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-300 ${
                    w.visible ? 'bg-primary-600' : 'bg-neutral-300'
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${w.visible ? 'translate-x-5' : ''}`} />
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="sticky bottom-0 bg-white border-t border-neutral-200 px-4 sm:px-6 py-4 space-y-3">
          <div aria-live="polite" className="space-y-1 text-sm">
            {!anyVisible && <p className="text-amber-700">Keep at least one widget visible</p>}
            {error && <p role="alert" className="text-red-600">{error}</p>}
            {dirty && anyVisible && !error && <p className="text-neutral-500">You have unsaved changes</p>}
          </div>

          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200">
              <span className="text-sm text-amber-900 flex-1 min-w-[10rem]">Reset the layout to the default order with all widgets shown?</span>
              <button type="button" onClick={handleReset} disabled={busy}
                className="h-10 px-4 text-sm font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50">
                {busy ? 'Resetting…' : 'Yes, reset'}
              </button>
              <button type="button" onClick={() => setConfirmReset(false)} disabled={busy}
                className="h-10 px-4 text-sm font-medium bg-white text-neutral-700 border border-neutral-200 rounded-lg hover:bg-neutral-50">
                Keep layout
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setConfirmReset(true)} disabled={busy}
                className="h-11 px-3 text-sm font-medium text-neutral-600 hover:text-neutral-900 mr-auto">
                Reset to default
              </button>
              <button type="button" onClick={onClose} disabled={busy}
                className="h-11 px-4 text-sm font-medium bg-white text-neutral-700 border border-neutral-200 rounded-lg hover:bg-neutral-50">
                Cancel
              </button>
              <button type="button" onClick={handleSave} disabled={!dirty || !anyVisible || busy}
                className="h-11 px-5 text-sm font-semibold bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed">
                {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
