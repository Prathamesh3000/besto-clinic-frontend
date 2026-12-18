import { useState } from 'react';
import { Star, Loader2 } from 'lucide-react';
import { Modal } from '../../platform/components/shared';
import { submitReview } from '../api';

/**
 * Small "Rate your visit" modal: 1-5 stars + optional comment.
 * `appointment` must be a completed appointment (doctor populated or id).
 */
export default function ReviewModal({ open, onClose, appointment, patientId, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    setRating(0); setHover(0); setComment(''); setError('');
    onClose();
  };

  const submit = async () => {
    if (!rating) { setError('Please select a rating from 1 to 5 stars.'); return; }
    setSaving(true);
    setError('');
    try {
      const doctorId = appointment?.doctor?._id || appointment?.doctor;
      const data = { appointmentId: appointment._id, doctor: doctorId, rating };
      if (comment.trim()) data.comment = comment.trim();
      await submitReview(patientId, data);
      onSubmitted?.(appointment);
      close();
    } catch (err) {
      setError(err.message || 'Could not submit your review. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Rate your visit">
      <div className="space-y-4">
        {appointment?.doctor?.name && (
          <p className="text-sm text-neutral-600">How was your visit with Dr. {appointment.doctor.name.replace(/^dr\.?\s*/i, '')}?</p>
        )}
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(n)}
              className="p-1"
            >
              <Star className={`h-7 w-7 ${(hover || rating) >= n ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}`} />
            </button>
          ))}
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Tell us more (optional)"
          className="w-full px-3 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-300"
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} className="h-9 px-4 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg">Cancel</button>
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="h-9 px-4 text-sm font-semibold bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Submit review
          </button>
        </div>
      </div>
    </Modal>
  );
}
