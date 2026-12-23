'use client';

import Image from 'next/image';

const palette = [
  { bg: 'var(--color-primary-light)', text: 'var(--color-primary)' },
  { bg: 'var(--color-accent-light)', text: 'var(--color-accent)' },
  { bg: 'var(--color-success-light)', text: 'var(--color-success-dark)' },
  { bg: 'var(--color-warning-light)', text: 'var(--color-warning)' },
  { bg: 'var(--color-info-light)', text: 'var(--color-info)' },
];

function hashName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const imageSize: Record<string, number> = {
  sm: 28,
  md: 36,
  lg: 48,
  xl: 80,
};

const sizeMap: Record<string, { container: string; text: string }> = {
  sm: { container: 'h-7 w-7', text: 'text-[11px]' },
  md: { container: 'h-9 w-9', text: 'text-xs' },
  lg: { container: 'h-12 w-12', text: 'text-sm' },
  xl: { container: 'h-20 w-20', text: 'text-2xl' },
};

interface AvatarProps {
  name: string;
  image?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function Avatar({ name, image, size = 'md', className = '' }: AvatarProps) {
  const colorIndex = hashName(name) % palette.length;
  const colors = palette[colorIndex];
  const dims = sizeMap[size];

  if (image) {
    return (
      <Image
        src={image}
        alt={name}
        width={imageSize[size]}
        height={imageSize[size]}
        className={`${dims.container} rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center rounded-full font-semibold ring-1 ring-inset ring-border ${dims.container} ${dims.text} ${className}`}
      style={{ backgroundColor: colors.bg, color: colors.text }}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
}
