import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { ArrowLeft, Search, Download, ChevronLeft, ChevronRight, Users, FileText, ChevronDown, Eye, X } from 'lucide-react';
import { getJob, listJobApplications, downloadApplicantResume, fetchApplicantResume, saveBlob } from '../api';

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ApplicantsTable() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [apps, setApps] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedCover, setExpandedCover] = useState(null);
  const [resumeBusyId, setResumeBusyId] = useState(null);
  const [resumeError, setResumeError] = useState('');
  /** Which row's resume menu is open, and where to draw it */
  const [resumeMenu, setResumeMenu] = useState(null);
  /** In-app PDF preview: { url, fileName } — url is an object URL we must revoke */
  const [preview, setPreview] = useState(null);

  const openResumeMenu = (app, el) => {
    if (resumeMenu?.appId === app._id) {
      setResumeMenu(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const menuH = 2 * 40 + 8; // two items + padding
    const openUpward = window.innerHeight - rect.bottom < menuH;
    setResumeMenu({
      appId: app._id,
      top: openUpward ? rect.top - menuH : rect.bottom + 4,
      left: rect.left,
    });
  };

  const handleResumeDownload = async (app) => {
    setResumeMenu(null);
    setResumeBusyId(app._id);
    setResumeError('');
    try {
      await downloadApplicantResume(app._id, app.resume?.fileName);
    } catch (err) {
      setResumeError(err.message || 'Could not download this resume.');
    } finally {
      setResumeBusyId(null);
    }
  };

  const handleResumeView = async (app) => {
    setResumeMenu(null);
    setResumeBusyId(app._id);
    setResumeError('');
    try {
      const blob = await fetchApplicantResume(app._id);
      const fileName = app.resume?.fileName || `resume-${app._id}.pdf`;
      // Resumes may be PDF, DOC or DOCX — only PDFs render in a browser frame,
      // so a Word file falls back to a download rather than a blank preview.
      const isPdf = blob.type.includes('pdf') || /\.pdf$/i.test(fileName);
      if (!isPdf) {
        saveBlob(blob, fileName);
        setResumeError('Word documents can\'t be previewed in the browser — the file was downloaded instead.');
        return;
      }
      setPreview({ url: URL.createObjectURL(blob), fileName });
    } catch (err) {
      setResumeError(err.message || 'Could not open this resume.');
    } finally {
      setResumeBusyId(null);
    }
  };

  const closePreview = useCallback(() => {
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  // Esc closes the preview; also release the object URL if we unmount with it open.
  useEffect(() => {
    if (!preview) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closePreview(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [preview, closePreview]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  const limit = 20;

  useEffect(() => {
    getJob(jobId)
      .then((r) => setJob(r.data))
      .catch(() => {});
  }, [jobId]);

  useEffect(() => {
    setLoading(true);
    listJobApplications(jobId, { page, limit, search: search.trim() || undefined })
      .then((r) => {
        setApps(Array.isArray(r.data) ? r.data : r.data?.items || []);
        setTotal(r.meta?.total ?? r.data?.total ?? 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [jobId, page, search]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/clinic/jobs" className="p-2 rounded-xl hover:bg-neutral-100 text-neutral-400 hover:text-neutral-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-neutral-900">{job?.title || 'Applicants'}</h1>
            <p className="text-sm text-neutral-500">{total} applicant{total !== 1 ? 's' : ''}</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name or email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-neutral-400">Loading...</div>
        ) : apps.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="w-10 h-10 text-neutral-200 mb-3" />
            <p className="text-neutral-500 font-medium">No applicants yet</p>
            <p className="text-sm text-neutral-400 mt-1">Applications will appear here once candidates apply</p>
          </div>
        ) : (
          <>
            {resumeError && (
              <div className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50/60 px-4 py-3 text-sm text-red-700">
                {resumeError}
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-neutral-100 bg-neutral-50/50">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Name</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Email</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Phone</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Applied</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Resume</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Cover Letter</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {apps.map((app) => (
                    <tr key={app._id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="px-5 py-3.5 text-sm font-medium text-neutral-900 whitespace-nowrap">{app.applicantName}</td>
                      <td className="px-5 py-3.5 text-sm text-neutral-600 whitespace-nowrap">
                        <a href={`mailto:${app.applicantEmail}`} className="hover:text-primary-600 transition-colors">{app.applicantEmail}</a>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-neutral-600 whitespace-nowrap">{app.applicantPhone || '—'}</td>
                      <td className="px-5 py-3.5 text-sm text-neutral-500 whitespace-nowrap">{formatDate(app.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        {app.resume?.fileUrl ? (
                          <button
                            type="button"
                            onClick={(e) => openResumeMenu(app, e.currentTarget)}
                            disabled={resumeBusyId === app._id}
                            className="inline-flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            {resumeBusyId === app._id ? 'Opening…' : (app.resume.fileName || 'Resume')}
                            <ChevronDown className={`w-3 h-3 transition-transform ${resumeMenu?.appId === app._id ? 'rotate-180' : ''}`} />
                          </button>
                        ) : (
                          <span className="text-sm text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {app.coverLetter ? (
                          <button
                            onClick={() => setExpandedCover(expandedCover === app._id ? null : app._id)}
                            className="inline-flex items-center gap-1 text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" /> View
                            <ChevronDown className={`w-3 h-3 transition-transform ${expandedCover === app._id ? 'rotate-180' : ''}`} />
                          </button>
                        ) : (
                          <span className="text-sm text-neutral-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {/* Expanded cover letter rows */}
                  {apps.map((app) =>
                    expandedCover === app._id && app.coverLetter ? (
                      <tr key={`${app._id}-cover`}>
                        <td colSpan={6} className="px-5 py-3 bg-neutral-50">
                          <p className="text-sm text-neutral-700 whitespace-pre-wrap max-w-3xl">{app.coverLetter}</p>
                        </td>
                      </tr>
                    ) : null,
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-neutral-100">
                <p className="text-sm text-neutral-500">
                  Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                    disabled={page === 1}
                    className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm text-neutral-600 px-2">Page {page} of {totalPages}</span>
                  <button
                    onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                    disabled={page === totalPages}
                    className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Resume action menu — portalled out of the table's overflow-x container */}
      {resumeMenu && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setResumeMenu(null)} />
          <div
            className="fixed z-[70] w-40 bg-white rounded-xl border border-neutral-200 shadow-lg py-1"
            style={{ top: resumeMenu.top, left: resumeMenu.left }}
          >
            {(() => {
              const app = apps.find((a) => a._id === resumeMenu.appId);
              if (!app) return null;
              return (
                <>
                  <button
                    onClick={() => handleResumeView(app)}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" /> View
                  </button>
                  <button
                    onClick={() => handleResumeDownload(app)}
                    className="flex items-center gap-2 w-full px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Download
                  </button>
                </>
              );
            })()}
          </div>
        </>,
        document.body,
      )}

      {/* Resume preview */}
      {preview && createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
          aria-label={`Resume preview: ${preview.fileName}`}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-neutral-100">
              <p className="text-sm font-semibold text-neutral-900 truncate">{preview.fileName}</p>
              <div className="flex items-center gap-2 shrink-0">
                {/* Already have the blob — save it straight from the object URL. */}
                <a
                  href={preview.url}
                  download={preview.fileName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-neutral-700 rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
                >
                  <Download className="w-4 h-4" /> Download
                </a>
                <button
                  onClick={closePreview}
                  aria-label="Close preview"
                  className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe src={preview.url} title={preview.fileName} className="flex-1 w-full border-0" />
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
