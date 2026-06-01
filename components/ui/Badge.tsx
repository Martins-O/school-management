import type { LucideIcon } from 'lucide-react';

interface BadgeProps {
  variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary';
  children?: React.ReactNode;
  size?: 'sm' | 'md';
  dot?: boolean;
  icon?: LucideIcon;
}

const variantStyles: Record<string, string> = {
  success: 'bg-success-light text-success',
  warning: 'bg-warning-light text-warning',
  danger: 'bg-danger-light text-danger',
  info: 'bg-info-light text-info',
  neutral: 'bg-background text-text-secondary',
  primary: 'bg-primary-light text-primary',
};

const sizeStyles: Record<string, string> = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
};

const dotSizes: Record<string, string> = {
  sm: 'h-2 w-2',
  md: 'h-2.5 w-2.5',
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
        className={`inline-block rounded-full ${dotSizes[size]} ${variantStyles[variant].split(' ')[0]}`}
        style={{ backgroundColor: 'currentColor' }}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${variantStyles[variant]} ${sizeStyles[size]}`}
    >
      {dot && !Icon && (
        <span className={`rounded-full ${dotSizes[size]} ${variantStyles[variant].split(' ')[0]}`} />
      )}
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </span>
  );
}
