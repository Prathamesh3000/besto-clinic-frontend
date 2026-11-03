import { useState, useEffect, useCallback } from 'react';
import { ClipboardList, Eye, Search } from 'lucide-react';
import { DataTable, EmptyState, Pagination, Spinner, ErrorAlert } from '../../platform/components/shared';
import { listPatientRegistrations } from '../api';
import RegistrationDetail from '../components/patientForm/RegistrationDetail';
import { REFERRAL_LABELS, inputCls, labelCls } from '../components/patientForm/formUtils';

const selectCls = 'px-3 py-2 border border-neutral-200 rounded-xl text-sm bg-white text-neutral-700 focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition-all cursor-pointer';
const LIMIT = 20;
const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-');

export default function NewPatients() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [source, setSource] = useState('');
  const [referral, setReferral] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchRows = useCallback(() => {
    setLoading(true);
    setError('');
    listPatientRegistrations({
      page, limit: LIMIT, source, referralSource: referral, from, to, search: debounced,
    })
      .then((res) => {
        const d = res.data || res;
        const list = Array.isArray(d) ? d : d.registrations || d.items || [];
        setRows(list);
        setTotal(res.meta?.total || d.pagination?.total || d.total || list.length);
      })
      .catch((err) => setError(err.message || 'Failed to load registrations'))
      .finally(() => setLoading(false));
  }, [page, source, referral, from, to, debounced]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const filter = (setter) => (e) => { setter(e.target.value); setPage(1); };

  const columns = [
    {
      key: 'patient', label: 'Patient',
      render: (r) => (
        <div>
          <p className="font-medium text-neutral-900">{r.patient?.name || '-'}</p>
          <p className="text-xs text-neutral-400">{r.patient?.phone}{r.patient?.age != null ? ` - ${r.patient.age} yrs` : ''}</p>
        </div>
      ),
    },
    { key: 'patientId', label: 'Patient ID', render: (r) => <span className="font-mono text-xs">{r.patient?.patientId || '-'}</span> },
    {
      key: 'source', label: 'Source',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${r.source === 'qr' ? 'bg-primary-50 text-primary-700' : 'bg-secondary-50 text-secondary-700'}`}>
          {r.source === 'qr' ? 'QR' : 'Reception'}
        </span>
      ),
    },
    { key: 'referralSource', label: 'Referral', render: (r) => REFERRAL_LABELS[r.referralSource] || r.referralSource || '-' },
    { key: 'createdAt', label: 'Registered', render: (r) => <span className="text-xs">{fmtDate(r.createdAt)}</span> },
    {
      key: 'view', label: '',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setOpenId(r._id || r.id); }}
          aria-label={`View registration of ${r.patient?.name || 'patient'}`}
          className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-primary-600"
        >
          <Eye className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto w-full space-y-6">
      <div className="animate-[fadeUp_0.4s_ease-out_both]">
        <h1 className="text-2xl font-semibold font-display text-neutral-900">New Patients</h1>
        <p className="text-sm text-neutral-500 mt-1">Every registration made at reception or through the clinic QR</p>
      </div>

      <div className="flex flex-wrap items-end gap-3 animate-[fadeUp_0.4s_ease-out_both]" style={{ animationDelay: '50ms' }}>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <label htmlFor="np-search" className="sr-only">Search by name or phone</label>
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input id="np-search" className={`${inputCls} !pl-10`} placeholder="Search name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div>
          <label htmlFor="np-source" className={labelCls}>Source</label>
          <select id="np-source" className={selectCls} value={source} onChange={filter(setSource)}>
            <option value="">All</option>
            <option value="reception">Reception</option>
            <option value="qr">QR</option>
          </select>
        </div>
        <div>
          <label htmlFor="np-ref" className={labelCls}>Referral</label>
          <select id="np-ref" className={selectCls} value={referral} onChange={filter(setReferral)}>
            <option value="">All</option>
            {Object.entries(REFERRAL_LABELS).filter(([k]) => k !== 'unknown').map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="np-from" className={labelCls}>From</label>
          <input id="np-from" type="date" className={selectCls} value={from} max={to || undefined} onChange={filter(setFrom)} />
        </div>
        <div>
          <label htmlFor="np-to" className={labelCls}>To</label>
          <input id="np-to" type="date" className={selectCls} value={to} min={from || undefined} onChange={filter(setTo)} />
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <Spinner />
      ) : rows.length === 0 && !error ? (
        <EmptyState icon={ClipboardList} title="No registrations found" message="Registrations made at reception or via the clinic QR will appear here." />
      ) : (
        <div className="animate-[fadeUp_0.4s_ease-out_both]" style={{ animationDelay: '100ms' }}>
          <DataTable columns={columns} data={rows} onRowClick={(r) => setOpenId(r._id || r.id)} />
          {total > LIMIT && <Pagination page={page} limit={LIMIT} total={total} onChange={setPage} />}
        </div>
      )}

      <RegistrationDetail id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
