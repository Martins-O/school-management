'use client';

import { Loader2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline' | 'accent';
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
    'bg-gradient-to-r from-primary to-accent text-on-primary shadow-md hover:shadow-lg hover:from-primary-dark hover:to-accent-dark active:from-primary-dark active:to-accent-dark',
  secondary:
    'bg-surface text-text-primary border border-border-strong/80 hover:border-primary/40 hover:bg-primary-light/50',
  danger:
    'bg-danger text-white shadow-sm hover:bg-danger/90 active:bg-danger/90',
  ghost:
    'bg-transparent text-text-secondary hover:bg-primary-light/60 hover:text-primary',
  outline:
    'bg-transparent text-text-primary border border-border-strong hover:border-primary/40 hover:bg-primary-light/40',
  accent:
    'bg-gradient-to-r from-accent to-warning text-white shadow-md hover:shadow-lg hover:from-accent-dark hover:to-warning active:from-accent-dark active:to-warning',
};

const sizeStyles: Record<string, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg',
  default: 'h-10 px-4 text-sm rounded-xl',
  md: 'h-10 px-4 text-sm rounded-xl',
  lg: 'h-11 px-5 text-sm rounded-xl',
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
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {!loading && IconLeft && <IconLeft className="h-4 w-4" />}
      {children}
      {!loading && IconRight && <IconRight className="h-4 w-4" />}
    </button>
  );
}
