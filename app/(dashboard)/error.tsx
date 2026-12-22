'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dashboard error boundary caught:', error);
  }, [error]);

  return (
    <div className="flex h-[60vh] items-center justify-center p-8">
      <div className="w-full max-w-md space-y-4 rounded-[28px] border border-border bg-surface p-8 text-center shadow-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-light text-2xl text-danger">!</div>
        <h1 className="font-display text-[28px] font-semibold text-text-primary">This page could not load</h1>
        <p className="text-sm leading-relaxed text-text-secondary">
          Something went wrong while loading this page. Please try again.
        </p>
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
