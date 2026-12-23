'use client';

import { AlertTriangle, X } from 'lucide-react';

interface ErrorAlertProps {
  /** Short heading shown above the message. */
  title?: string;
  /** The main error text. Can contain new lines. */
  message?: string | null;
  /** Optional list of extra details, for example field errors or row errors. */
  details?: string[];
  /** Optional next step that helps the user fix the problem. */
  hint?: string;
  onDismiss?: () => void;
  className?: string;
}

/**
 * Detailed error banner used across dashboard pages.
 * It always shows three things when available: what failed, the reason,
 * and a hint for the next step.
 */
export function ErrorAlert({
  title = 'Something went wrong',
  message,
  details,
  hint,
  onDismiss,
  className = '',
}: ErrorAlertProps) {
  if (!message && (!details || details.length === 0)) return null;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm ${className}`}
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
        <AlertTriangle className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-bold text-danger">{title}</p>
        {message && (
          <p className="whitespace-pre-line break-words text-text-primary">{message}</p>
        )}
        {details && details.length > 0 && (
          <ul className="list-disc space-y-0.5 pl-4 text-xs text-text-secondary">
            {details.map((detail, i) => (
              <li key={i}>{detail}</li>
            ))}
          </ul>
        )}
        {hint && <p className="text-xs text-text-secondary">{hint}</p>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="rounded-lg p-1 text-text-muted transition-colors hover:bg-danger/10 hover:text-danger"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
