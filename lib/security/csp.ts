/**
 * Content-Security-Policy for the app.
 *
 * Production scripts require a per-request nonce and never allow
 * `'unsafe-inline'` or `'unsafe-eval'`. 'strict-dynamic' lets scripts loaded by
 * a trusted script run without adding host allowlists. Development keeps the
 * looser script policy because Next.js hot reload and React Refresh use eval
 * and inline scripts.
 *
 * `style-src` still allows `'unsafe-inline'` because React, Tailwind and
 * recharts emit inline style attributes that nonces do not cover.
 */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function buildCsp(nonce: string, isDev: boolean = process.env.NODE_ENV === 'development'): string {
  const scriptSrc = isDev
    ? "'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com"
    : `'self' 'nonce-${nonce}' 'strict-dynamic'`;

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "object-src 'none'",
    "connect-src 'self' https://*.sentry.io https://vitals.vercel-insights.com https://*.google-analytics.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}
