import { useState, useEffect, useMemo } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { Modal, ErrorAlert, Spinner } from '../../platform/components/shared';
import { setDoctorPermissions, getPermissionCatalog, getRole } from '../api';
import { useTenantAuth } from '../TenantAuthContext';

// "appointment" -> "Appointment", "careCompliance" -> "Care Compliance"
const humanize = (s) => s.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
const permLabel = (key) => humanize(key.split(':')[1] || key);

/**
 * Pick any permission to give ONE doctor on top of the Doctor role.
 * - Already part of the Doctor role: shown ticked and locked ("Role").
 * - Permissions you don't hold yourself can't be handed out: shown locked.
 */
export default function DoctorPermissionsModal({ open, doctor, onClose, onSaved }) {
  const { permissions: myPerms, user: me } = useTenantAuth();
  const holdsAll = ['super_admin', 'owner'].includes(me?.role); // saved roles can predate newer permissions
  const [groups, setGroups] = useState([]);
  const [rolePerms, setRolePerms] = useState([]);
  const [selected, setSelected] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open || !doctor) return;
    setSelected(Array.isArray(doctor.extraPermissions) ? doctor.extraPermissions : []);
    setError(null); setQuery(''); setExpanded({});
    setLoading(true);
    Promise.all([getPermissionCatalog(), getRole('doctor')])
      .then(([cat, role]) => {
        setGroups(cat?.data?.groups || []);
        setRolePerms(role?.data?.permissions || []);
      })
      .catch((e) => setError(e?.message || 'Could not load permissions'))
      .finally(() => setLoading(false));
  }, [open, doctor]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => groups
    .map((g) => ({ ...g, perms: g.perms.filter((p) => !q || p.toLowerCase().includes(q) || g.key.toLowerCase().includes(q) || humanize(g.key).toLowerCase().includes(q)) }))
    .filter((g) => g.perms.length), [groups, q]);

  const locked = (p) => rolePerms.includes(p) || (!holdsAll && !myPerms.includes(p));
  const toggle = (p) => setSelected((s) => (s.includes(p) ? s.filter((k) => k !== p) : [...s, p]));

  const save = async () => {
    setSaving(true); setError(null);
    try {
      const extras = selected.filter((p) => !rolePerms.includes(p));
      const res = await setDoctorPermissions(doctor._id || doctor.id, extras);
      onSaved?.(res?.data || res);
      onClose();
    } catch (e) {
      setError(e?.message || 'Could not save permissions');
    } finally { setSaving(false); }
  };

  const extraCount = selected.filter((p) => !rolePerms.includes(p)).length;

  return (
    <Modal open={open} onClose={onClose} title={`Permissions — ${doctor?.name || ''}`} wide>
      <div className="space-y-4">
        {error && <ErrorAlert message={error} />}
        <p className="text-sm text-neutral-600">
          Tick any extra permission to give <span className="font-medium">this doctor only</span>, on top of the standard Doctor role.
          Locked ticks are already part of the Doctor role; greyed boxes are permissions you don&apos;t hold yourself.
          Changes reach the doctor when they reload or reopen the app.
        </p>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search permissions (e.g. appointment, invoice)"
            className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-200 rounded-lg outline-none focus:border-primary-300 focus:ring-2 focus:ring-primary-100" />
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : (
          <div className="border border-neutral-200 rounded-xl max-h-[420px] overflow-y-auto divide-y divide-neutral-100">
            {visible.map((g) => {
              const open_ = q ? true : !!expanded[g.key];
              const extras = g.perms.filter((p) => selected.includes(p) && !rolePerms.includes(p)).length;
              return (
                <div key={g.key}>
                  <button type="button" onClick={() => setExpanded((e) => ({ ...e, [g.key]: !e[g.key] }))}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-neutral-50 transition">
                    <span className="flex items-center gap-2.5">
                      <span className="text-sm font-medium text-neutral-700">{humanize(g.key)}</span>
                      {extras > 0 && <span className="text-[10px] font-semibold text-primary-700 bg-primary-50 rounded-full px-2 py-0.5">+{extras} extra</span>}
                    </span>
                    {open_ ? <ChevronUp className="h-3.5 w-3.5 text-neutral-400" /> : <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />}
                  </button>
                  {open_ && (
                    <div className="px-4 pb-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                      {g.perms.map((p) => {
                        const fromRole = rolePerms.includes(p);
                        const isLocked = locked(p);
                        return (
                          <label key={p} className={`flex items-center gap-2 py-0.5 ${isLocked ? 'opacity-60' : 'cursor-pointer'}`}>
                            <input type="checkbox" className="rounded border-neutral-300" disabled={isLocked}
                              checked={fromRole || selected.includes(p)} onChange={() => toggle(p)} />
                            <span className="text-sm text-neutral-700">{permLabel(p)}</span>
                            <span className="text-[10px] text-neutral-400 font-mono">{p}</span>
                            {fromRole && <span className="text-[10px] text-neutral-500 bg-neutral-100 rounded px-1">Role</span>}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            {!visible.length && <p className="p-4 text-sm text-neutral-500">No permissions match.</p>}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-neutral-500">{extraCount} extra permission{extraCount === 1 ? '' : 's'} selected</span>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2.5 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition">Cancel</button>
            <button type="button" onClick={save} disabled={saving || loading} className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg bg-primary-600 hover:bg-primary-700 transition-all disabled:opacity-50">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
