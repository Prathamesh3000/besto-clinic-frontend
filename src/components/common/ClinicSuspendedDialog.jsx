import { ShieldAlert } from 'lucide-react';

/**
 * Shown when a login is refused because the product owner suspended the clinic.
 *
 * A suspended clinic is not a credential problem, so it gets a blocking dialog
 * rather than the inline error line — and it carries the reason the product owner
 * typed, which is the only thing that tells the user what to do next.
 *
 * Shared by the staff and patient login pages: both refuse through the same
 * CLINIC_SUSPENDED code, so both should say the same thing.
 *
 * @param {Error|null} error   rejected login error; render nothing when null
 * @param {Function}   onClose dismiss handler
 */
export default function ClinicSuspendedDialog({ error, onClose }) {
  if (!error) return null;

  const { clinicName, reason } = error.details || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clinic-suspended-title"
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7 text-red-600" />
        </div>

        <h2 id="clinic-suspended-title" className="text-xl font-bold text-neutral-900 mt-4">
          Access denied
        </h2>

        <p className="text-sm text-neutral-500 mt-2">
          {clinicName
            ? <>Access to <strong>{clinicName}</strong> has been suspended.</>
            : 'This clinic account has been suspended.'}
        </p>

        {reason && (
          <div className="mt-4 text-left bg-red-50/70 border border-red-200 rounded-xl px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-red-700">Reason</p>
            <p className="text-sm text-red-800 mt-1 break-words">{reason}</p>
          </div>
        )}

        <p className="text-xs text-neutral-400 mt-4">
          Please contact support to restore access.
        </p>

        <button
          onClick={onClose}
          className="mt-5 w-full py-2.5 text-sm font-semibold text-white bg-neutral-900 rounded-xl hover:bg-neutral-800 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
