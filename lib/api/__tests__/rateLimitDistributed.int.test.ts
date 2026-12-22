import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import RateLimit from '@/lib/models/RateLimit';
import { rateLimit, tenantRateLimit } from '../rateLimit';

function req(): NextRequest {
  return new NextRequest('http://localhost/api/x');
}

describe('Distributed rate limiting (MongoDB-backed)', () => {
  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
    await RateLimit.createIndexes();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('stores the counter in the database and enforces max across calls', async () => {
    expect(await rateLimit(req(), 2)).toBeNull();
    expect(await rateLimit(req(), 2)).toBeNull();
    const limited = await rateLimit(req(), 2);

    expect(limited).not.toBeNull();
    expect(limited!.status).toBe(429);
    expect(await RateLimit.countDocuments({ key: 'ip:127.0.0.1' })).toBe(1);
    expect((await RateLimit.findOne({ key: 'ip:127.0.0.1' }).lean())?.count).toBe(3);
  });

  it('allows exactly max requests when called concurrently', async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => rateLimit(req(), 2)));
    const allowed = results.filter((r) => r === null).length;
    const limited = results.filter((r) => r !== null).length;

    expect(allowed).toBe(2);
    expect(limited).toBe(3);
  });

  it('tracks tenant buckets separately from IP buckets', async () => {
    expect(await tenantRateLimit('school-1', 1)).toBeNull();
    expect(await tenantRateLimit('school-1', 1)).not.toBeNull();
    expect(await tenantRateLimit('school-2', 1)).toBeNull();
    expect(await rateLimit(req(), 1)).toBeNull();
  });
});
