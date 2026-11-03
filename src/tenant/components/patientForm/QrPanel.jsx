import { useRef, useState, useCallback } from 'react';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { Download, Printer, Copy, Check, RefreshCw, QrCode } from 'lucide-react';
import { ConfirmDialog } from '../../../platform/components/shared';
import { cardCls, btnPrimary, btnGhost } from './formUtils';

const escapeHtml = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * QR panel of the form builder. QR content is the contract deep link
 * bestoclinic://clinic/<clinicCode>/register?t=<token>.
 * Enable/regenerate act immediately on the server (independent of the draft form).
 */
export default function QrPanel({ clinic, qr, busy, onToggle, onRegenerate }) {
  const canvasRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const link = clinic?.clinicCode && qr?.token
    ? `bestoclinic://clinic/${clinic.clinicCode}/register?t=${qr.token}`
    : null;

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${(clinic?.name || 'clinic').replace(/\s+/g, '-').toLowerCase()}-registration-qr.png`;
    a.click();
  }, [clinic?.name]);

  const handlePrint = useCallback(() => {
    const canvas = canvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html><head><title>Registration QR - ${escapeHtml(clinic?.name)}</title>
      <style>
        @page { size: A5 portrait; margin: 0; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: system-ui, sans-serif; background: #fff; padding: 40px; }
        .card { border: 2px solid #e5e7eb; border-radius: 24px; padding: 48px 40px; text-align: center; max-width: 400px; width: 100%; }
        h1 { font-size: 24px; color: #111; margin-bottom: 4px; }
        .sub { font-size: 16px; color: #374151; margin-bottom: 24px; font-weight: 600; }
        .qr { display: inline-block; padding: 16px; border: 2px solid #f3f4f6; border-radius: 16px; margin-bottom: 20px; }
        p { font-size: 13px; color: #6b7280; margin-bottom: 4px; }
        .brand { font-size: 11px; color: #d1d5db; margin-top: 24px; }
      </style></head><body>
      <div class="card">
        <h1>${escapeHtml(clinic?.name) || 'Clinic'}</h1>
        <div class="sub">New Patient Registration</div>
        <div class="qr"><img src="${url}" width="260" height="260" /></div>
        <p>Open the BestoClinic app and scan this code</p>
        <p>to fill in your registration form.</p>
        <div class="brand">Powered by BestoClinic</div>
      </div></body></html>`);
    win.document.close();
    win.onload = () => { win.print(); };
  }, [clinic?.name]);

  const handleCopy = () => {
    if (!link) return;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className={`${cardCls} p-5`}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary-50"><QrCode className="h-4 w-4 text-primary-600" /></div>
          <h3 className="font-semibold font-display text-neutral-900 text-sm">Registration QR</h3>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(qr?.enabled)}
          aria-label="Enable QR registration"
          disabled={busy || !qr}
          onClick={() => onToggle(!qr?.enabled)}
          className={`relative h-6 w-11 rounded-full transition-colors disabled:opacity-50 ${qr?.enabled ? 'bg-primary-600' : 'bg-neutral-300'}`}
        >
          <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${qr?.enabled ? 'translate-x-5' : ''}`} />
        </button>
      </div>

      {!clinic?.clinicCode ? (
        <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3">
          This clinic has no clinic code yet, so a QR cannot be generated.
        </p>
      ) : !link ? (
        <p className="text-xs text-neutral-500">QR token not available yet. Save the form to generate one.</p>
      ) : (
        <>
          <div className={`flex justify-center ${qr.enabled ? '' : 'opacity-30'}`}>
            <div className="bg-white border-2 border-neutral-200 rounded-2xl p-4">
              <QRCodeSVG value={link} size={176} level="M" includeMargin={false} />
            </div>
          </div>
          <p className="text-xs text-center mt-3 text-neutral-500">
            {qr.enabled
              ? 'Patients scan this in the BestoClinic app to register.'
              : 'QR registration is switched off. Scans will be rejected.'}
          </p>
          <button
            type="button"
            onClick={handleCopy}
            className="mt-2 w-full flex items-center justify-center gap-1.5 text-[11px] font-mono text-neutral-400 hover:text-neutral-600 break-all"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600 shrink-0" /> : <Copy className="h-3 w-3 shrink-0" />}
            <span className="truncate">{copied ? 'Copied' : 'Copy link'}</span>
          </button>
          <div className="flex flex-wrap gap-2 mt-4">
            <button type="button" onClick={handleDownload} className={`${btnPrimary} !px-4 flex items-center gap-1.5`}>
              <Download className="h-4 w-4" /> PNG
            </button>
            <button type="button" onClick={handlePrint} className={`${btnGhost} flex items-center gap-1.5`}>
              <Printer className="h-4 w-4" /> Print
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={busy}
              className={`${btnGhost} flex items-center gap-1.5 text-red-600`}
            >
              <RefreshCw className="h-4 w-4" /> Regenerate
            </button>
          </div>
          <div ref={canvasRef} className="hidden" aria-hidden="true">
            <QRCodeCanvas value={link} size={600} level="M" includeMargin />
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Regenerate QR code?"
        message="The current QR code will stop working immediately. Any printed copies must be replaced with the new one."
        danger
        loading={busy}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => { await onRegenerate(); setConfirmOpen(false); }}
      />
    </div>
  );
}
