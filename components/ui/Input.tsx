'use client';

import { useId } from 'react';
import { Search } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface InputProps {
  label?: string;
  error?: string;
  helperText?: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  className?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  iconLeft?: LucideIcon;
  variant?: 'default' | 'search';
}

export function Input({
  label,
  error,
  helperText,
  type = 'text',
  placeholder,
  value,
  onChange,
  disabled = false,
  className = '',
  min,
  max,
  step,
  iconLeft: IconLeft,
  variant = 'default',
}: InputProps) {
  const id = useId();
  const isSearch = variant === 'search';
  const LeftIcon = IconLeft || (isSearch ? Search : undefined);

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </label>
      )}
      <div className="relative">
        {LeftIcon && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
            <LeftIcon className="h-4 w-4 text-text-muted" />
          </div>
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          aria-invalid={error ? true : undefined}
          className={`block h-11 w-full rounded-xl border bg-surface px-3.5 text-sm text-text-primary shadow-xs transition-all duration-150 hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-background disabled:text-text-muted ${
            LeftIcon ? 'pl-10' : ''
          } ${error ? 'border-danger' : 'border-border-strong/80'}`}
        />
      </div>
      {helperText && !error && (
        <p className="mt-1.5 text-xs text-text-muted">{helperText}</p>
      )}
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
