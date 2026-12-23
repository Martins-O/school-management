'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Root error boundary caught:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-8">
      <div className="w-full max-w-md space-y-4 rounded-[28px] border border-border bg-surface p-8 text-center shadow-lg">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-light text-2xl text-danger">!</div>
        <h1 className="font-display text-[30px] font-semibold text-text-primary">Something went wrong</h1>
        <p className="text-sm leading-relaxed text-text-secondary">
          An unexpected error occurred. Please try again.
        </p>
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
