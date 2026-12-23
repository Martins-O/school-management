'use client';

import { useEffect, useCallback } from 'react';
import { X } from 'lucide-react';

const widthStyles: Record<string, string> = {
  '400': 'max-w-[400px]',
  '480': 'max-w-[480px]',
  '640': 'max-w-[640px]',
};

interface SlidePanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: 400 | 480 | 640;
}

export function SlidePanel({
  open,
  onClose,
  title,
  children,
  footer,
  width = 480,
}: SlidePanelProps) {
  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [open, handleEscape]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`modal-enter relative flex h-full w-full ${widthStyles[String(width)]} flex-col border-l border-border bg-surface shadow-xl`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-text-primary">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-background hover:text-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-border bg-background/50 px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
