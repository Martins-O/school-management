import type { LucideIcon } from 'lucide-react';

interface BadgeProps {
  variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary';
  children?: React.ReactNode;
  size?: 'sm' | 'md';
  dot?: boolean;
  icon?: LucideIcon;
}

const variantStyles: Record<string, string> = {
  success: 'bg-success-light text-success ring-success/15',
  warning: 'bg-warning-light text-warning ring-warning/15',
  danger: 'bg-danger-light text-danger ring-danger/15',
  info: 'bg-info-light text-info ring-info/15',
  neutral: 'bg-background text-text-secondary ring-border',
  primary: 'bg-primary-light text-primary ring-primary/15',
};

const dotStyles: Record<string, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-text-muted',
  primary: 'bg-primary',
};

const sizeStyles: Record<string, string> = {
  sm: 'px-2.5 py-0.5 text-[11px]',
  md: 'px-3 py-1 text-xs',
};

const dotSizes: Record<string, string> = {
  sm: 'h-1.5 w-1.5',
  md: 'h-2 w-2',
};

export function Badge({
  variant,
  children,
  size = 'sm',
  dot = false,
  icon: Icon,
}: BadgeProps) {
  if (dot && !children) {
    return (
      <span
        className={`inline-block rounded-full ${dotSizes[size]} ${dotStyles[variant]}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset ${variantStyles[variant]} ${sizeStyles[size]}`}
    >
      {dot && !Icon && (
        <span className={`rounded-full ${dotSizes[size]} ${dotStyles[variant]}`} />
      )}
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  );
}
