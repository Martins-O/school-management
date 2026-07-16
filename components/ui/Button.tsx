'use client';

import { Loader2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'default' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit';
  children: React.ReactNode;
  className?: string;
  iconLeft?: LucideIcon;
  iconRight?: LucideIcon;
}

const variantStyles: Record<string, string> = {
  primary:
    'bg-primary text-white hover:bg-primary-dark focus:ring-primary focus:ring-opacity-40',
  secondary:
    'bg-surface text-text-primary border border-border hover:bg-background focus:ring-border',
  danger:
    'bg-danger text-white hover:bg-red-700 focus:ring-danger focus:ring-opacity-40',
  ghost:
    'bg-transparent text-text-secondary hover:bg-background focus:ring-border',
  outline:
    'bg-transparent text-text-primary border border-border hover:bg-background focus:ring-border',
};

const sizeStyles: Record<string, string> = {
  sm: 'h-8 px-3 text-xs',
  default: 'h-9 px-4 text-sm',
  md: 'h-9 px-4 text-sm',
  lg: 'h-10 px-5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'default',
  loading = false,
  disabled = false,
  onClick,
  type = 'button',
  children,
  className = '',
  iconLeft: IconLeft,
  iconRight: IconRight,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {!loading && IconLeft && <IconLeft className="h-4 w-4" />}
      {children}
      {!loading && IconRight && <IconRight className="h-4 w-4" />}
    </button>
  );
}
