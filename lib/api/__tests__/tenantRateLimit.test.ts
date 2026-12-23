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

import { tenantRateLimit, tenantRateLimitDb } from '../rateLimit';

describe('tenantRateLimit (shared store)', () => {
  beforeEach(() => {
    fake.rows.clear();
  });

  it('allows first request for a school', async () => {
    expect(await tenantRateLimit('school1', 5)).toBeNull();
  });

  it('blocks after exceeding max requests', async () => {
    for (let i = 0; i < 5; i++) {
      await tenantRateLimit('school2', 5);
    }

    const result = await tenantRateLimit('school2', 5);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(429);
  });

  it('tracks schools independently', async () => {
    for (let i = 0; i < 5; i++) {
      await tenantRateLimit('schoolA', 5);
    }

    expect(await tenantRateLimit('schoolA', 5)).not.toBeNull();
    expect(await tenantRateLimit('schoolB', 5)).toBeNull();
  });

  it('returns null for empty schoolId', async () => {
    expect(await tenantRateLimit('', 5)).toBeNull();
  });

  it('returns TENANT_RATE_LIMIT code on 429', async () => {
    for (let i = 0; i < 3; i++) {
      await tenantRateLimit('school3', 3);
    }

    const result = await tenantRateLimit('school3', 3);
    expect(result).not.toBeNull();
    const body = (await result!.json()) as Record<string, unknown>;
    expect(body.code).toBe('TENANT_RATE_LIMIT');
  });
});

describe('tenantRateLimitDb', () => {
  beforeEach(() => {
    fake.rows.clear();
  });

  it('allows first request', async () => {
    expect(await tenantRateLimitDb('school1', 10)).toBeNull();
  });

  it('blocks after exceeding max', async () => {
    for (let i = 0; i < 10; i++) {
      await tenantRateLimitDb('school2', 10);
    }
    const result = await tenantRateLimitDb('school2', 10);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(429);
  });

  it('does not count up past the limit', async () => {
    await tenantRateLimitDb('school3', 2);
    await tenantRateLimitDb('school3', 2);
    expect(await tenantRateLimitDb('school3', 2)).not.toBeNull();
    expect(fake.rows.get('tenant:school3')?.count).toBe(3);
  });

  it('returns null for empty schoolId', async () => {
    expect(await tenantRateLimitDb('', 10)).toBeNull();
  });
});
