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
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`relative w-full ${widthStyles[String(width)]} h-full bg-surface shadow-lg translate-x-0 transition-transform duration-200`}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-text-muted hover:bg-background hover:text-text-primary transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-4" style={{ height: 'calc(100% - 140px)' }}>
          {children}
        </div>
        {footer && (
          <div className="absolute bottom-0 left-0 right-0 flex items-center justify-end gap-3 border-t border-border bg-surface px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
