'use client';

import { useId } from 'react';

interface TextareaProps {
  label?: string;
  error?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function Textarea({
  label,
  error,
  value,
  onChange,
  rows = 3,
  placeholder,
  disabled = false,
  className = '',
}: TextareaProps) {
  const id = useId();

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </label>
      )}
      <textarea
        id={id}
        value={value}
        onChange={onChange}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        className={`block w-full rounded-xl border bg-surface px-3.5 py-3 text-sm text-text-primary shadow-xs transition-all duration-150 hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-background disabled:text-text-muted ${
          error ? 'border-danger' : 'border-border-strong/80'
        }`}
      />
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
