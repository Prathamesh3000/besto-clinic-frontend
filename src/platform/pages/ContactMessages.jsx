import { useState, useEffect, useCallback } from 'react';
import { Mail, Search, Trash2, MailOpen, Reply } from 'lucide-react';
import {
  listContactMessages, markContactMessageRead, deleteContactMessage,
} from '../api';
import {
  DataTable, Modal, ConfirmDialog, Pagination, Spinner, ErrorAlert, EmptyState, TabBar,
} from '../components/shared';

const LIMIT = 20;

const SUBJECT_LABELS = {
  '': 'General',
  pricing: 'Pricing',
  support: 'Support',
  partnership: 'Partnership',
  other: 'Other',
};

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
];

const formatDate = (d) => new Date(d).toLocaleString(undefined, {
  dateStyle: 'medium', timeStyle: 'short',
});

export default function ContactMessages() {
  const [messages, setMessages] = useState([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [subject, setSubject] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce the search box so we don't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    const params = { page, limit: LIMIT };
    if (status) params.status = status;
    if (subject) params.subject = subject;
    if (search) params.search = search;
    listContactMessages(params)
      .then((res) => {
        setMessages(res.data || []);
        setTotal(res.total || 0);
        setUnreadCount(res.unreadCount || 0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [page, status, subject, search]);

  useEffect(() => { load(); }, [load]);

  const openMessage = async (msg) => {
    setSelected(msg);
    if (!msg.isRead) {
      try {
        await markContactMessageRead(msg._id, true);
        setMessages((prev) => prev.map((m) => (m._id === msg._id ? { ...m, isRead: true } : m)));
        setUnreadCount((c) => Math.max(c - 1, 0));
      } catch { /* non-critical — message still opens */ }
    }
  };

  const markUnread = async (msg) => {
    try {
      await markContactMessageRead(msg._id, false);
      setSelected(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteContactMessage(toDelete._id);
      setToDelete(null);
      setSelected(null);
      // Step back a page if we just removed the last row on it.
      if (messages.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'From',
      render: (m) => (
        <div className="flex items-center gap-2.5">
          <span className={`w-2 h-2 rounded-full shrink-0 ${m.isRead ? 'bg-transparent' : 'bg-primary-600'}`} />
          <div className="min-w-0">
            <p className={`truncate ${m.isRead ? 'text-neutral-700' : 'font-semibold text-neutral-900'}`}>{m.name}</p>
            <p className="text-xs text-neutral-400 truncate">{m.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (m) => (
        <span className="text-xs px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-600 font-medium">
          {SUBJECT_LABELS[m.subject] || m.subject}
        </span>
      ),
    },
    {
      key: 'message',
      label: 'Message',
      render: (m) => (
        <p className={`max-w-md truncate ${m.isRead ? 'text-neutral-500' : 'text-neutral-800'}`}>{m.message}</p>
      ),
    },
    {
      key: 'createdAt',
      label: 'Received',
      render: (m) => <span className="text-xs text-neutral-500 whitespace-nowrap">{formatDate(m.createdAt)}</span>,
    },
    {
      key: 'actions',
      label: '',
      render: (m) => (
        <button
          onClick={(e) => { e.stopPropagation(); setToDelete(m); }}
          className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition"
          title="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-neutral-900">Contact Messages</h2>
          <p className="text-sm text-neutral-500 mt-0.5">
            Enquiries submitted from the website contact form
            {unreadCount > 0 && <> · <span className="font-medium text-primary-600">{unreadCount} unread</span></>}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <TabBar
          tabs={STATUS_TABS}
          active={status}
          onChange={(k) => { setStatus(k); setPage(1); }}
        />
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, message"
              className="pl-9 pr-3 py-2 text-sm rounded-lg border border-neutral-300 bg-white w-64 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
            />
          </div>
          <select
            value={subject}
            onChange={(e) => { setSubject(e.target.value); setPage(1); }}
            className="px-3 py-2 text-sm rounded-lg border border-neutral-300 bg-white"
          >
            <option value="">All subjects</option>
            {Object.entries(SUBJECT_LABELS).filter(([k]) => k).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <Spinner />
      ) : messages.length === 0 ? (
        <EmptyState icon={Mail} title="No messages" message="Contact form submissions will appear here." />
      ) : (
        <>
          <DataTable columns={columns} data={messages} onRowClick={openMessage} />
          <Pagination page={page} limit={LIMIT} total={total} onChange={setPage} />
        </>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Contact Message" wide>
        {selected && (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-neutral-400 uppercase tracking-wide mb-1">From</p>
                <p className="font-medium text-neutral-900">{selected.name}</p>
                <a href={`mailto:${selected.email}`} className="text-primary-600 hover:underline">{selected.email}</a>
              </div>
              <div>
                <p className="text-xs text-neutral-400 uppercase tracking-wide mb-1">Subject</p>
                <p className="text-neutral-900">{SUBJECT_LABELS[selected.subject] || selected.subject}</p>
                <p className="text-xs text-neutral-500 mt-1">{formatDate(selected.createdAt)}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-neutral-400 uppercase tracking-wide mb-1">Message</p>
              <p className="text-sm text-neutral-800 whitespace-pre-wrap bg-neutral-50 rounded-xl p-4 border border-neutral-200">
                {selected.message}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                onClick={() => setToDelete(selected)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
              <button
                onClick={() => markUnread(selected)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-neutral-600 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition"
              >
                <MailOpen className="h-4 w-4" /> Mark as unread
              </button>
              <a
                href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: Your BestoClinic enquiry${selected.subject ? ` (${SUBJECT_LABELS[selected.subject]})` : ''}`)}`}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition"
              >
                <Reply className="h-4 w-4" /> Reply by email
              </a>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete message"
        message={toDelete ? `Delete the message from ${toDelete.name}? This cannot be undone.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        danger
        loading={deleting}
      />
    </div>
  );
}
