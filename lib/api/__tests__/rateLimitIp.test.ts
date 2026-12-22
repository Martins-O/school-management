import { describe, it, expect, vi, beforeEach } from 'vitest';

const fake = vi.hoisted(() => ({
  rows: new Map<string, { count: number; resetAt: number }>(),
}));

vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));

vi.mock('@/lib/models/RateLimit', () => ({
  default: {
    findOneAndUpdate: vi.fn((filter: { key: string }) => {
      const now = Date.now();
      const existing = fake.rows.get(filter.key);
      const row =
        !existing || existing.resetAt <= now
          ? { count: 1, resetAt: now + 60_000 }
          : { count: existing.count + 1, resetAt: existing.resetAt };
      fake.rows.set(filter.key, row);
      return { lean: async () => row };
    }),
  },
}));

import { NextRequest } from 'next/server';
import { rateLimit } from '../rateLimit';

function req(headers: Record<string, string> = {}): NextRequest {
  return new NextRequest('http://localhost/api/x', { headers });
}

describe('rateLimit IP resolution (SEC-08)', () => {
  beforeEach(() => {
    delete process.env.TRUSTED_PROXY_COUNT;
    fake.rows.clear();
  });

  it('cannot be bypassed by rotating X-Forwarded-For with no trusted proxy configured', async () => {
    // With TRUSTED_PROXY_COUNT unset we ignore XFF entirely, so every one of
    // these requests must land in the same bucket.
    const responses = [];
    for (let i = 0; i < 5; i++) {
      responses.push(await rateLimit(req({ 'x-forwarded-for': `10.0.0.${i}` }), 3));
    }

    // 1st passes, 2nd passes, 3rd passes, 4th + 5th are limited.
    expect(responses[0]).toBeNull();
    expect(responses[1]).toBeNull();
    expect(responses[2]).toBeNull();
    expect(responses[3]).not.toBeNull();
    expect(responses[4]).not.toBeNull();
    expect(responses[3]!.status).toBe(429);
  });

  it('uses the trusted last hop when TRUSTED_PROXY_COUNT is set', async () => {
    process.env.TRUSTED_PROXY_COUNT = '1';

    // Client-supplied prefix varies; our own proxy appends the real client IP.
    // Only the LAST entry may be used as the bucket key.
    const r1 = await rateLimit(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }), 3);
    const r2 = await rateLimit(req({ 'x-forwarded-for': '9.9.9.9, 2.2.2.2' }), 3);
    const r3 = await rateLimit(req({ 'x-forwarded-for': '8.8.8.8, 2.2.2.2' }), 3);
    const r4 = await rateLimit(req({ 'x-forwarded-for': '7.7.7.7, 2.2.2.2' }), 3);

    expect(r1).toBeNull();
    expect(r2).toBeNull();
    expect(r3).toBeNull();
    // Same real client IP (2.2.2.2) despite a differing spoofed prefix.
    expect(r4).not.toBeNull();
  });

  it('separates genuinely different clients behind the trusted proxy', async () => {
    process.env.TRUSTED_PROXY_COUNT = '1';

    expect(await rateLimit(req({ 'x-forwarded-for': '1.1.1.1, 4.4.4.4' }), 1)).toBeNull();
    expect(await rateLimit(req({ 'x-forwarded-for': '1.1.1.1, 5.5.5.5' }), 1)).toBeNull();
  });

  it('returns a well-formed 429 envelope', async () => {
    const max = 1;
    await rateLimit(req({ 'x-forwarded-for': '6.6.6.6' }), max);
    const limited = await rateLimit(req({ 'x-forwarded-for': '6.6.6.6' }), max);

    expect(limited).not.toBeNull();
    expect(limited!.status).toBe(429);
  });
});
