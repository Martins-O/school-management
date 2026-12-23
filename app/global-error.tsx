'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html>
      <body>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '2rem', fontFamily: 'system-ui, sans-serif', background: '#F7F5FF', color: '#1E1B4B', textAlign: 'center' }}>
          <span style={{ display: 'flex', width: '56px', height: '56px', alignItems: 'center', justifyContent: 'center', borderRadius: '16px', background: '#FEE2E2', color: '#EF4444', fontSize: '24px', fontWeight: 600 }}>!</span>
          <h2 style={{ margin: 0, fontSize: '26px' }}>Something went wrong</h2>
          <p style={{ margin: 0, color: '#4C4673', fontSize: '14px' }}>The application hit an unexpected error. You can try again.</p>
          <button
            onClick={() => reset()}
            style={{
              padding: '0.65rem 1.25rem',
              marginTop: '0.5rem',
              cursor: 'pointer',
              border: 'none',
              borderRadius: '12px',
              background: '#7C3AED',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
