import { describe, it, expect } from 'vitest';
import { buildCsp, createNonce } from '../security/csp';

describe('Content-Security-Policy', () => {
  it('uses a nonce and no unsafe script directives in production', () => {
    const csp = buildCsp('test-nonce', false);

    expect(csp).toContain("script-src 'self' 'nonce-test-nonce' 'strict-dynamic'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it('keeps eval enabled only for development hot reload', () => {
    const csp = buildCsp('dev-nonce', true);

    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com");
  });

  it('creates a unique base64 nonce', () => {
    const a = createNonce();
    const b = createNonce();

    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(a.length).toBeGreaterThanOrEqual(16);
  });
});
