import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';

vi.mock('next-auth', () => ({
  getServerSession: vi.fn().mockResolvedValue({
    user: { id: '00000000000000000000000b', schoolId: '00000000000000000000000a', role: 'ADMIN' },
  }),
}));

import mongoose from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { startMemoryServer, stopMemoryServer, clearTestDb, connectTestDb } from '@/tests/helpers/db';
import { insertDocuments } from '@/tests/helpers/seed';
import IdempotencyCache from '@/lib/models/IdempotencyCache';
import { withIdempotency } from '../withIdempotency';

const SCHOOL_A = '00000000000000000000000a';
const USER_A = '00000000000000000000000b';

describe('withIdempotency — database claim', () => {
  beforeAll(async () => {
    await startMemoryServer();
    await connectTestDb();
    await IdempotencyCache.createIndexes();
  });

  afterAll(async () => {
    await stopMemoryServer();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  const request = (key: string) =>
    new NextRequest('http://localhost/api/test', {
      method: 'POST',
      headers: { 'Idempotency-Key': key },
    });

  it('lets only one of two concurrent requests run the handler', async () => {
    let calls = 0;
    const handler = async () => {
      calls++;
      await new Promise((resolve) => setTimeout(resolve, 100));
      return NextResponse.json({ ok: true, calls });
    };

    const [a, b] = await Promise.all([
      withIdempotency(request('race-key'), handler),
      withIdempotency(request('race-key'), handler),
    ]);

    expect(calls).toBe(1);
    expect([a.status, b.status].sort()).toEqual([200, 409]);

    const replay = await withIdempotency(request('race-key'), handler);
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ ok: true, calls: 1 });
    expect(calls).toBe(1);
  });

  it('takes over a stale pending claim', async () => {
    const old = new Date(Date.now() - 10 * 60_000);
    await insertDocuments(IdempotencyCache.collection.collectionName, [
      {
        schoolId: new mongoose.Types.ObjectId(SCHOOL_A),
        userId: new mongoose.Types.ObjectId(USER_A),
        route: '/api/test',
        key: 'stale-key',
        response: null,
        status: 0,
        expiresAt: new Date(Date.now() + 60 * 60_000),
        createdAt: old,
        updatedAt: old,
      },
    ]);

    const handler = vi.fn().mockResolvedValue(NextResponse.json({ recovered: true }));
    const res = await withIdempotency(request('stale-key'), handler);

    expect(res.status).toBe(200);
    expect(handler).toHaveBeenCalledOnce();

    const stored = await IdempotencyCache.findOne({ key: 'stale-key' }).lean();
    expect(stored?.status).toBe(200);
  });

  it('lets a fixed request retry with the same key after a 400', async () => {
    const bad = vi.fn().mockResolvedValue(
      NextResponse.json({ error: 'Invalid body' }, { status: 400 })
    );
    const first = await withIdempotency(request('fix-key'), bad);
    expect(first.status).toBe(400);

    const good = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }, { status: 201 }));
    const second = await withIdempotency(request('fix-key'), good);

    expect(second.status).toBe(201);
    expect(good).toHaveBeenCalledOnce();

    const replay = await withIdempotency(request('fix-key'), vi.fn());
    expect(replay.status).toBe(201);
  });

  it('returns 409 for a fresh pending claim', async () => {
    const now = new Date();
    await insertDocuments(IdempotencyCache.collection.collectionName, [
      {
        schoolId: new mongoose.Types.ObjectId(SCHOOL_A),
        userId: new mongoose.Types.ObjectId(USER_A),
        route: '/api/test',
        key: 'fresh-key',
        response: null,
        status: 0,
        expiresAt: new Date(Date.now() + 60 * 60_000),
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));
    const res = await withIdempotency(request('fresh-key'), handler);

    expect(res.status).toBe(409);
    expect(handler).not.toHaveBeenCalled();
  });
});
