'use client';

import { useEffect, useRef } from 'react';

export default function ApiDocsPage() {
  const swaggerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!swaggerRef.current) return;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/swagger-ui-dist@5/swagger-ui.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js';
    script.onload = async () => {
      try {
        const res = await fetch('/api/docs/openapi.json');
        const spec = await res.json();

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const SwaggerUIBundle = (window as any).SwaggerUIBundle;
        if (SwaggerUIBundle && swaggerRef.current) {
          SwaggerUIBundle({
            spec,
            dom_id: '#swagger-ui',
            deepLinking: true,
            presets: [
              SwaggerUIBundle.presets.apis,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              (SwaggerUIBundle as any).SwaggerUIStandalonePreset,
            ],
            layout: 'BaseLayout',
          });
        }
      } catch {
        // spec fetch failed
      }
    };
    document.body.appendChild(script);

    return () => {
      link.remove();
      script.remove();
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto py-6">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-text-primary">API Documentation</h1>
        <p className="text-sm text-text-muted mt-1">
          Interactive API reference for the School Management System
        </p>
      </div>
      <div id="swagger-ui" ref={swaggerRef} className="bg-surface rounded-lg border border-border" />
    </div>
  );
}
