'use client';

export default function SentryExamplePage() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>Sentry Test Page</h1>
      <p>Click the button below to trigger a test error.</p>
      <button
        onClick={() => {
          throw new Error('Sentry test error — triggered from /sentry-example-page');
        }}
        style={{
          padding: '0.75rem 1.5rem',
          background: '#e53e3e',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: 'pointer',
          fontSize: '1rem',
        }}
      >
        Trigger Test Error
      </button>
    </div>
  );
}
