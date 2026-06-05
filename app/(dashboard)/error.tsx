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
    <div className="flex items-center justify-center h-[60vh] p-8">
      <div className="max-w-md text-center space-y-4">
        <div className="text-6xl">⚠</div>
        <h1 className="text-xl font-bold text-text-primary">Dashboard error</h1>
        <p className="text-text-secondary text-sm">
          Something went wrong loading this page.
        </p>
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
