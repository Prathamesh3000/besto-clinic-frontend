import { useState, useEffect, useCallback } from 'react';
import { Search, Download, Phone, Mail, CalendarClock, Users, Clock, BadgeCheck, TrendingUp } from 'lucide-react';
import { listLeads, getLeadSummary, updateLead, addLeadNote } from '../api';
import {
  DataTable, Modal, Pagination, Spinner, ErrorAlert, EmptyState, TabBar, StatCard,
} from '../components/shared';

const LIMIT = 20;

const SEGMENT_TABS = [
  { key: '', label: 'All' },
  { key: 'trial_active', label: 'On trial' },
  { key: 'trial_ended', label: 'Trial ended' },
  { key: 'free', label: 'Free plan' },
  { key: 'paid', label: 'Converted' },
];

const SEGMENT_STYLE = {
  trial_active: ['On trial', 'bg-blue-50 text-blue-700'],
  trial_ended: ['Trial ended', 'bg-amber-50 text-amber-700'],
  free: ['Free plan', 'bg-neutral-100 text-neutral-700'],
  paid: ['Paying', 'bg-emerald-50 text-emerald-700'],
};

const STAGES = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'interested', label: 'Interested' },
  { key: 'converted', label: 'Converted' },
  { key: 'lost', label: 'Lost' },
];

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—');
const fmtDateTime = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

function SegmentBadge({ segment }) {
  const [label, cls] = SEGMENT_STYLE[segment] || [segment, 'bg-neutral-100 text-neutral-700'];
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{label}</span>;
}

function trialText(l) {
  if (l.segment === 'trial_active') return `${l.daysLeft} day${l.daysLeft === 1 ? '' : 's'} left`;
  if (l.segment === 'trial_ended') return `Ended ${l.daysSinceTrialEnd}d ago`;
  return '—';
}

function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [page, setPage] = useState(1);
  const [segment, setSegment] = useState('');
  const [stage, setStage] = useState('');
  const [dueOnly, setDueOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filters = useCallback(() => {
    const p = {};
    if (segment) p.segment = segment;
    if (stage) p.stage = stage;
    if (dueOnly) p.followUp = 'due';
    if (search) p.search = search;
    return p;
  }, [segment, stage, dueOnly, search]);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    listLeads({ page, limit: LIMIT, ...filters() })
      .then((res) => {
        setLeads((res.data || []).map((l) => ({ ...l, id: l.slug })));
        setTotal(res.meta?.total ?? res.pagination?.total ?? res.total ?? 0);
      })
      .catch((e) => setError(e.message || 'Failed to load leads'))
      .finally(() => setLoading(false));
    getLeadSummary().then((r) => setSummary(r.data)).catch(() => {});
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  const patchLocal = (updated) => {
    const row = { ...updated, id: updated.slug };
    setLeads((ls) => ls.map((l) => (l.slug === row.slug ? row : l)));
    setSelected(row);
    getLeadSummary().then((r) => setSummary(r.data)).catch(() => {});
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows = [];
      for (let p = 1; p <= 50; p += 1) {
        const res = await listLeads({ page: p, limit: 100, ...filters() });
        rows.push(...(res.data || []));
        const t = res.meta?.total ?? res.pagination?.total ?? res.total ?? 0;
        if (rows.length >= t || !(res.data || []).length) break;
      }
      const head = ['Clinic', 'Owner', 'Email', 'Phone', 'City', 'Plan', 'Status', 'Signed up', 'Trial ends', 'Stage', 'Next follow-up', 'Last contacted', 'Latest note'];
      const lines = [head.join(',')].concat(rows.map((l) => [
        l.clinicName, l.ownerName, l.email, l.phone, l.city, l.plan, SEGMENT_STYLE[l.segment]?.[0] || l.segment,
        fmtDate(l.signedUpAt), fmtDate(l.trialEndsAt), l.stage, fmtDate(l.nextFollowUpAt), fmtDate(l.lastContactedAt),
        l.notes?.[0]?.text,
      ].map(csvCell).join(',')));
      const blob = new Blob([`﻿${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: 'clinic', label: 'Clinic',
      render: (l) => (
        <div>
          <p className="font-medium text-neutral-900">{l.clinicName}</p>
          <p className="text-xs text-neutral-500">{l.city || l.slug}</p>
        </div>
      ),
    },
    {
      key: 'contact', label: 'Contact',
      render: (l) => (
        <div className="text-xs">
          <p className="text-sm text-neutral-800">{l.ownerName || '—'}</p>
          <p className="text-neutral-500">{l.email}</p>
          <p className="text-neutral-500">{l.phone || 'No phone'}</p>
        </div>
      ),
    },
    { key: 'segment', label: 'Status', render: (l) => <SegmentBadge segment={l.segment} /> },
    { key: 'trial', label: 'Trial', render: (l) => <span className="text-xs">{trialText(l)}</span> },
    { key: 'signedUpAt', label: 'Signed up', render: (l) => <span className="text-xs">{fmtDate(l.signedUpAt)}</span> },
    {
      key: 'stage', label: 'Stage',
      render: (l) => <span className="text-xs font-medium capitalize">{l.stage}</span>,
    },
    {
      key: 'next', label: 'Follow-up',
      render: (l) => {
        const overdue = l.nextFollowUpAt && new Date(l.nextFollowUpAt) <= new Date() && !['converted', 'lost'].includes(l.stage);
        return <span className={`text-xs ${overdue ? 'text-red-600 font-semibold' : ''}`}>{fmtDate(l.nextFollowUpAt)}</span>;
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-neutral-900">Leads</h2>
          <p className="text-sm text-neutral-500">Free-plan and free-trial signups. Follow up before and after the trial ends to convert them.</p>
        </div>
        <button
          onClick={exportCsv}
          disabled={exporting}
          className="flex items-center gap-2 px-4 py-2 text-sm rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 disabled:opacity-50"
        >
          <Download className="h-4 w-4" /> {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="On trial" value={summary.trialActive} icon={Clock} color="blue" />
          <StatCard title="Trial ended — follow up" value={summary.trialEnded} icon={Users} color="yellow" />
          <StatCard title="Follow-ups due" value={summary.followUpsDue} icon={CalendarClock} color="red" />
          <StatCard title="Converted" value={summary.paid} subtitle={`${summary.conversionRate}% of all leads`} icon={BadgeCheck} color="green" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <TabBar tabs={SEGMENT_TABS} active={segment} onChange={(k) => { setSegment(k); setPage(1); }} />
        <select
          value={stage}
          onChange={(e) => { setStage(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-neutral-300 rounded-xl text-sm bg-white"
        >
          <option value="">Any stage</option>
          {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input type="checkbox" checked={dueOnly} onChange={(e) => { setDueOnly(e.target.checked); setPage(1); }} />
          Follow-ups due
        </label>
        <div className="relative ml-auto">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, email, phone"
            className="pl-9 pr-3 py-2 border border-neutral-300 rounded-xl text-sm w-64"
          />
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? <Spinner /> : leads.length === 0 ? (
        <EmptyState icon={TrendingUp} title="No leads found" message="Free and trial signups will appear here automatically." />
      ) : (
        <>
          <DataTable columns={columns} data={leads} onRowClick={setSelected} />
          <Pagination page={page} limit={LIMIT} total={total} onChange={setPage} />
        </>
      )}

      <LeadModal lead={selected} onClose={() => setSelected(null)} onChanged={patchLocal} />
    </div>
  );
}

function LeadModal({ lead, onClose, onChanged }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { setNote(''); setErr(''); }, [lead?.slug]);

  if (!lead) return null;

  const run = async (fn) => {
    setBusy(true);
    setErr('');
    try { onChanged((await fn()).data); } catch (e) { setErr(e.message || 'Could not save'); } finally { setBusy(false); }
  };

  return (
    <Modal open={!!lead} onClose={onClose} title={lead.clinicName}>
      <div className="space-y-5 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentBadge segment={lead.segment} />
          <span className="text-xs text-neutral-500">Plan: {lead.plan} · {trialText(lead)} · Signed up {fmtDate(lead.signedUpAt)}</span>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-neutral-50 rounded-xl p-4">
          <div><p className="text-xs text-neutral-500">Owner</p><p className="font-medium">{lead.ownerName || '—'}</p></div>
          <div><p className="text-xs text-neutral-500">City</p><p className="font-medium">{lead.city || '—'}</p></div>
          <div>
            <p className="text-xs text-neutral-500">Email</p>
            <a href={`mailto:${lead.email}`} className="font-medium text-primary-600 inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{lead.email}</a>
          </div>
          <div>
            <p className="text-xs text-neutral-500">Phone</p>
            {lead.phone
              ? <a href={`tel:${lead.phone}`} className="font-medium text-primary-600 inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{lead.phone}</a>
              : <p className="font-medium">—</p>}
          </div>
          <div><p className="text-xs text-neutral-500">Patients added</p><p className="font-medium">{lead.patientsCount}</p></div>
          <div><p className="text-xs text-neutral-500">Doctors added</p><p className="font-medium">{lead.doctorsCount}</p></div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-neutral-500 mb-1">Stage</label>
            <select
              value={lead.stage}
              disabled={busy}
              onChange={(e) => run(() => updateLead(lead.slug, { stage: e.target.value }))}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg bg-white"
            >
              {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-neutral-500 mb-1">Next follow-up</label>
            <input
              type="date"
              disabled={busy}
              value={toDateInput(lead.nextFollowUpAt)}
              onChange={(e) => run(() => updateLead(lead.slug, { nextFollowUpAt: e.target.value ? new Date(`${e.target.value}T09:00:00`).toISOString() : null }))}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-neutral-500 mb-1">Add a call / feedback note</label>
          <textarea
            rows={3}
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Spoke to Dr. Sharma — likes scheduling, wants WhatsApp reminders."
            className="w-full px-3 py-2 border border-neutral-300 rounded-lg"
          />
          <button
            disabled={busy || !note.trim()}
            onClick={() => run(async () => { const r = await addLeadNote(lead.slug, note.trim()); setNote(''); return r; })}
            className="mt-2 px-4 py-2 bg-primary-600 text-white rounded-lg disabled:opacity-50"
          >
            Save note
          </button>
          {err && <p className="text-xs text-red-600 mt-2">{err}</p>}
        </div>

        {lead.notes?.length > 0 && (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {lead.notes.map((n, i) => (
              <div key={`${n.at}-${i}`} className="rounded-lg border border-neutral-200 p-3">
                <p className="text-neutral-800 whitespace-pre-wrap">{n.text}</p>
                <p className="text-[11px] text-neutral-400 mt-1">{n.by} · {fmtDateTime(n.at)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
