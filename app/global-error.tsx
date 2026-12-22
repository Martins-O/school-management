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
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '2rem', fontFamily: 'system-ui, sans-serif', background: '#F5F2EB', color: '#17211E', textAlign: 'center' }}>
          <span style={{ display: 'flex', width: '56px', height: '56px', alignItems: 'center', justifyContent: 'center', borderRadius: '16px', background: '#FCE8E5', color: '#C0392B', fontSize: '24px', fontWeight: 600 }}>!</span>
          <h2 style={{ margin: 0, fontSize: '26px' }}>Something went wrong</h2>
          <p style={{ margin: 0, color: '#4C5A55', fontSize: '14px' }}>The application hit an unexpected error. You can try again.</p>
          <button
            onClick={() => reset()}
            style={{
              padding: '0.65rem 1.25rem',
              marginTop: '0.5rem',
              cursor: 'pointer',
              border: 'none',
              borderRadius: '12px',
              background: '#0E5E4E',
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
