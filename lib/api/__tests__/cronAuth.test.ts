import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { verifyCronRequest } from '../cronAuth';

/**
 * Vercel Cron invokes a configured path with GET and
 * `Authorization: Bearer $CRON_SECRET`. The cron routes previously required
 * `x-internal-token` and exported only POST, so no scheduled job ever ran.
 */
describe('verifyCronRequest', () => {
  const CRON = 'cron-secret-value';
  const INTERNAL = 'internal-token-value';

  beforeEach(() => {
    process.env.CRON_SECRET = CRON;
    process.env.INTERNAL_API_TOKEN = INTERNAL;
  });

  afterEach(() => {
    delete process.env.CRON_SECRET;
    delete process.env.INTERNAL_API_TOKEN;
  });

  function req(headers: Record<string, string>) {
    return new NextRequest('http://localhost/api/cron/fee-overdue-check', { headers });
  }

  describe('Vercel Cron convention', () => {
    it('accepts Authorization: Bearer $CRON_SECRET', () => {
      expect(verifyCronRequest(req({ authorization: `Bearer ${CRON}` }))).toBeNull();
    });

    it('rejects a wrong CRON_SECRET with 401', async () => {
      const res = verifyCronRequest(req({ authorization: 'Bearer wrong-secret' }));
      expect(res).not.toBeNull();
      expect(res!.status).toBe(401);
    });

    it('rejects a missing Authorization header', () => {
      const res = verifyCronRequest(req({}));
      expect(res!.status).toBe(401);
    });

    it('rejects an empty bearer value', () => {
      expect(verifyCronRequest(req({ authorization: 'Bearer ' }))!.status).toBe(401);
    });

    it('does not accept a CRON_SECRET sent as x-internal-token', () => {
      // The two secrets are distinct; cross-use must not authenticate.
      const res = verifyCronRequest(req({ 'x-internal-token': CRON }));
      expect(res!.status).toBe(401);
    });

    it('does not accept an INTERNAL_API_TOKEN sent as a bearer', () => {
      const res = verifyCronRequest(req({ authorization: `Bearer ${INTERNAL}` }));
      expect(res!.status).toBe(401);
    });
  });

  describe('manual runner convention', () => {
    it('accepts x-internal-token against INTERNAL_API_TOKEN', () => {
      expect(verifyCronRequest(req({ 'x-internal-token': INTERNAL }))).toBeNull();
    });

    it('rejects a wrong internal token', () => {
      expect(verifyCronRequest(req({ 'x-internal-token': 'nope' }))!.status).toBe(401);
    });
  });

  describe('fail-closed behaviour', () => {
    it('returns 503 when neither secret is configured', () => {
      delete process.env.CRON_SECRET;
      delete process.env.INTERNAL_API_TOKEN;

      const res = verifyCronRequest(req({ authorization: 'Bearer anything' }));
      expect(res!.status).toBe(503);
    });

    it('does not allow an empty CRON_SECRET to authenticate', () => {
      delete process.env.INTERNAL_API_TOKEN;
      process.env.CRON_SECRET = '';
      expect(verifyCronRequest(req({ authorization: 'Bearer ' }))!.status).toBe(503);
    });

    it('still accepts the remaining secret when only one is configured', () => {
      delete process.env.CRON_SECRET;
      expect(verifyCronRequest(req({ 'x-internal-token': INTERNAL }))).toBeNull();
    });
  });

  it('does not throw on a length-mismatched token', () => {
    // A naive timingSafeEqual throws on differing buffer lengths, which would
    // surface as a 500 instead of a clean 401.
    expect(() => verifyCronRequest(req({ authorization: 'Bearer short' }))).not.toThrow();
  });
});