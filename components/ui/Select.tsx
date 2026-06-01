'use client';

import { useId } from 'react';

interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  label?: string;
  error?: string;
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
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-primary">
          {label}
        </label>
      )}
      <select
        id={id}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`block w-full rounded-md border px-3 py-2 text-sm text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 disabled:cursor-not-allowed disabled:bg-background disabled:text-text-muted ${
          error ? 'border-danger' : 'border-border'
        }`}
        style={{ height: '40px' }}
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
      {error && (
        <p className="mt-1 text-xs text-danger">{error}</p>
      )}
    </div>
  );
}
