'use client';

import { useId } from 'react';

interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  label?: string;
  error?: string;
  helperText?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: Option[];
  disabled?: boolean;
  className?: string;
  placeholder?: boolean;
  placeholderText?: string;
}

export function Select({
  label,
  error,
  helperText,
  value,
  onChange,
  options,
  disabled = false,
  className = '',
  placeholder = false,
  placeholderText = 'Select...',
}: SelectProps) {
  const id = useId();

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </label>
      )}
      <select
        id={id}
        value={value}
        onChange={onChange}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        className={`block h-11 w-full rounded-xl border bg-surface px-3.5 text-sm text-text-primary shadow-xs transition-all duration-150 hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-background disabled:text-text-muted ${
          error ? 'border-danger' : 'border-border-strong/80'
        }`}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholderText}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {helperText && !error && (
        <p className="mt-1.5 text-xs text-text-muted">{helperText}</p>
      )}
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
