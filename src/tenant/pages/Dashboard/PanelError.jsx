import { AlertTriangle } from 'lucide-react';

/** Compact in-card error state shared by dashboard panels. */
export default function PanelError({ onRetry, message = "Couldn't load this section", className = '' }) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center text-center gap-2 py-10 flex-1 ${className}`}
    >
      <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
        <AlertTriangle className="h-5 w-5 text-red-500" />
      </div>
      <p className="text-xs font-medium text-neutral-600">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-medium text-primary-600 hover:text-primary-700 px-3 py-1.5 rounded-lg hover:bg-primary-50 transition-colors"
        >
          Retry
        </button>
      )}
    </div>
  );
}
