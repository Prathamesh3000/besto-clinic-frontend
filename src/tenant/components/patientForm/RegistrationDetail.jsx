import { useEffect, useState } from 'react';
import { Drawer, Spinner, ErrorAlert } from '../../../platform/components/shared';
import { getPatientRegistration } from '../../api';
import { resolveAssetUrl } from '../../../lib/assetUrl';
import { REFERRAL_LABELS, sortedFields } from './formUtils';

const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-');

function displayValue(field, value) {
  if (value === undefined || value === null || value === '') return '-';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const opt = field?.options?.find((o) => o.value === value);
  if (opt) return opt.label;
  if (field?.key === 'referralSource') return REFERRAL_LABELS[value] || value;
  return String(value);
}

/** Right-hand drawer with the answers and signature of one registration. */
export default function RegistrationDetail({ id, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return undefined;
    let cancelled = false;
    getPatientRegistration(id)
      .then((res) => { if (!cancelled) { setData(res.data || res); setError(''); } })
      .catch((err) => { if (!cancelled) setError(err.message || 'Failed to load registration'); });
    return () => { cancelled = true; setData(null); setError(''); };
  }, [id]);

  const fields = sortedFields(data?.formSnapshot?.fields || data?.formSnapshot || []).filter((f) => f.type !== 'signature');
  const known = new Set(fields.map((f) => f.key));
  const extra = Object.keys(data?.answers || {}).filter((k) => !known.has(k));
  const sig = data?.signature || data?.signatureUrl;
  const sigSrc = sig && (sig.startsWith('data:') ? sig : resolveAssetUrl(sig));

  return (
    <Drawer open={Boolean(id)} onClose={onClose} title="Registration details">
      <div className="p-6 space-y-6">
        {error && <ErrorAlert message={error} />}
        {!data && !error && <Spinner />}
        {data && (
          <>
            <div>
              <h4 className="text-lg font-semibold font-display text-neutral-900">{data.patient?.name || data.answers?.name || 'Patient'}</h4>
              <p className="text-xs text-neutral-500 mt-0.5">
                {data.patient?.patientId && <span className="font-mono">{data.patient.patientId} - </span>}
                {data.source === 'qr' ? 'Via QR' : 'At reception'} - {fmtDateTime(data.createdAt)}
              </p>
            </div>

            <dl className="divide-y divide-neutral-100 border border-neutral-100 rounded-xl">
              {fields.map((f) => (
                <div key={f.key} className="px-4 py-2.5 grid grid-cols-3 gap-3 text-sm">
                  <dt className="text-neutral-500 col-span-1">{f.label}</dt>
                  <dd className="col-span-2 text-neutral-900 whitespace-pre-wrap break-words">{displayValue(f, data.answers?.[f.key])}</dd>
                </div>
              ))}
              {extra.map((k) => (
                <div key={k} className="px-4 py-2.5 grid grid-cols-3 gap-3 text-sm">
                  <dt className="text-neutral-500 col-span-1">{k}</dt>
                  <dd className="col-span-2 text-neutral-900 whitespace-pre-wrap break-words">{displayValue(null, data.answers[k])}</dd>
                </div>
              ))}
              {!fields.length && !extra.length && (
                <div className="px-4 py-3 text-sm text-neutral-400">No answers recorded.</div>
              )}
            </dl>

            {data.consentText && (
              <div>
                <p className="text-xs font-semibold text-neutral-500 mb-1.5">Consent</p>
                <p className="text-xs text-neutral-600 bg-neutral-50 rounded-xl p-3 leading-relaxed">{data.consentText}</p>
                {data.consentAcceptedAt && <p className="text-[11px] text-neutral-400 mt-1">Accepted {fmtDateTime(data.consentAcceptedAt)}</p>}
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-neutral-500 mb-1.5">Signature</p>
              {sigSrc ? (
                <img src={sigSrc} alt="Patient signature" className="w-full max-w-sm border border-neutral-200 rounded-xl bg-white" />
              ) : (
                <p className="text-sm text-neutral-400">{data.hasSignature ? 'Signature stored but not available.' : 'No signature captured.'}</p>
              )}
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
}
