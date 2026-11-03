import { useRef, useEffect, useState, useCallback } from 'react';
import { Eraser } from 'lucide-react';
import { MAX_SIGNATURE_BYTES, dataUrlBytes } from './formUtils';

const W = 600;
const H = 200;

/** Re-encode the canvas at decreasing scale until the PNG fits the size cap. */
function exportPng(canvas) {
  let url = canvas.toDataURL('image/png');
  let scale = 1;
  while (dataUrlBytes(url) > MAX_SIGNATURE_BYTES && scale > 0.2) {
    scale -= 0.2;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(canvas.width * scale));
    c.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(canvas, 0, 0, c.width, c.height);
    url = c.toDataURL('image/png');
  }
  return url;
}

/**
 * Canvas signature pad (pointer events cover mouse, touch and pen).
 * onChange receives a PNG data URL (<= 300 KB) or an empty string when cleared.
 */
export default function SignaturePad({ value, onChange, disabled, invalid, id }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const [hasInk, setHasInk] = useState(false);

  const resetCanvas = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
  }, []);

  useEffect(() => { resetCanvas(); }, [resetCanvas]);

  // Parent cleared the value (e.g. "Register another") -> wipe the canvas.
  useEffect(() => {
    if (!value) resetCanvas();
  }, [value, resetCanvas]);
  const inked = hasInk && Boolean(value);

  const pos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const start = (e) => {
    if (disabled) return;
    e.preventDefault();
    canvasRef.current.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    last.current = pos(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.arc(last.current.x, last.current.y, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = '#111827';
    ctx.fill();
  };

  const move = (e) => {
    if (!drawing.current) return;
    e.preventDefault();
    const p = pos(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };

  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    setHasInk(true);
    onChange?.(exportPng(canvasRef.current));
  };

  const clear = () => {
    resetCanvas();
    setHasInk(false);
    onChange?.('');
  };

  return (
    <div>
      <div className={`relative rounded-xl border bg-white overflow-hidden ${invalid ? 'border-red-300' : 'border-neutral-200'} ${disabled ? 'opacity-60' : ''}`}>
        <canvas
          id={id}
          ref={canvasRef}
          width={W}
          height={H}
          role="img"
          aria-label="Signature pad. Draw your signature with a finger, stylus or mouse."
          className="w-full h-40 touch-none cursor-crosshair block"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onPointerLeave={end}
        />
        {!inked && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-neutral-300 select-none">
            Sign here
          </span>
        )}
      </div>
      <div className="flex justify-end mt-1.5">
        <button
          type="button"
          onClick={clear}
          disabled={disabled || !inked}
          className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-800 disabled:opacity-40"
        >
          <Eraser className="h-3.5 w-3.5" /> Clear
        </button>
      </div>
    </div>
  );
}
