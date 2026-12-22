import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockFindOneAndUpdate, mockFindOne, mockUpdateOne, mockDeleteOne, mockGetServerSession, mockLoggerError } =
  vi.hoisted(() => ({
    mockFindOneAndUpdate: vi.fn(),
    mockFindOne: vi.fn(),
    mockUpdateOne: vi.fn(),
    mockDeleteOne: vi.fn(),
    mockGetServerSession: vi.fn(),
    mockLoggerError: vi.fn(),
  }));

vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));
vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: mockLoggerError },
}));
vi.mock('@/lib/models/IdempotencyCache', () => ({
  default: {
    findOneAndUpdate: mockFindOneAndUpdate,
    findOne: mockFindOne,
    updateOne: mockUpdateOne,
    deleteOne: mockDeleteOne,
  },
}));
vi.mock('next-auth', () => ({ getServerSession: mockGetServerSession }));

import { NextRequest, NextResponse } from 'next/server';
import { withIdempotency } from '../withIdempotency';

const SCHOOL_A = '00000000000000000000000a';
const USER_A = '00000000000000000000000b';

function chainResult(value: unknown) {
  return { lean: vi.fn().mockResolvedValue(value) };
}

/** Simulate the unique-index collision when a doc already holds the scope. */
function duplicateKey(entry: unknown) {
  mockFindOneAndUpdate.mockRejectedValue({ code: 11000 });
  mockFindOne.mockReturnValue(chainResult(entry));
}

function sessionFor(schoolId: string | undefined, id = USER_A) {
  return Promise.resolve({
    user: { id, schoolId, role: 'ADMIN' },
  } as never);
}

const makeRequest = (key?: string, path = '/api/test') =>
  new NextRequest(`http://localhost${path}`, {
    headers: key ? { 'Idempotency-Key': key } : undefined,
  });

describe('withIdempotency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockReturnValue(sessionFor(SCHOOL_A));
    mockFindOneAndUpdate.mockResolvedValue({ response: null, status: 0 });
    mockUpdateOne.mockResolvedValue({ acknowledged: true });
    mockDeleteOne.mockResolvedValue({ acknowledged: true });
  });

  it('calls handler directly when no Idempotency-Key header', async () => {
    const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

    const res = await withIdempotency(makeRequest(), handler);

    expect(handler).toHaveBeenCalledOnce();
    expect(mockFindOneAndUpdate).not.toHaveBeenCalled();
    expect((await res.json()).ok).toBe(true);
  });

  it('returns cached response when key already completed', async () => {
    duplicateKey({ response: { cached: true }, status: 200 });
    const handler = vi.fn();

    const res = await withIdempotency(makeRequest('key-1'), handler);

    expect(handler).not.toHaveBeenCalled();
    expect((await res.json()).cached).toBe(true);
  });

  it('returns 409 when another request holds the same key', async () => {
    duplicateKey({ response: null, status: 0 });
    const handler = vi.fn();

    const res = await withIdempotency(makeRequest('key-race'), handler);

    expect(handler).not.toHaveBeenCalled();
    expect(res.status).toBe(409);
  });

  it('propagates a non-duplicate claim error', async () => {
    mockFindOneAndUpdate.mockRejectedValue(new Error('db down'));
    const handler = vi.fn();

    await expect(withIdempotency(makeRequest('key-err'), handler)).rejects.toThrow('db down');
    expect(handler).not.toHaveBeenCalled();
  });

  it('claims before running the handler and stores the response on cache miss', async () => {
    const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }, { status: 200 }));

    const res = await withIdempotency(makeRequest('key-2'), handler);

    expect(handler).toHaveBeenCalledOnce();
    expect(mockUpdateOne).toHaveBeenCalledOnce();
    const call = mockUpdateOne.mock.calls[0];
    expect(call[0].key).toBe('key-2');
    expect(call[1].$set.response).toEqual({ ok: true });
    expect(call[1].$set.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
  });

  it('only takes over a pending claim that is stale', async () => {
    const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

    await withIdempotency(makeRequest('key-stale'), handler);

    const [filter] = mockFindOneAndUpdate.mock.calls[0];
    expect(filter.status).toEqual({ $lt: 200 });
    expect(filter.updatedAt.$lte).toBeInstanceOf(Date);
    expect(filter.updatedAt.$lte.getTime()).toBeLessThan(Date.now() - 60_000);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('releases the claim and does not cache 5xx responses', async () => {
    const handler = vi.fn().mockResolvedValue(
      new NextResponse('Server Error', { status: 500 })
    );

    await withIdempotency(makeRequest('key-3'), handler);

    expect(mockUpdateOne).not.toHaveBeenCalled();
    expect(mockDeleteOne).toHaveBeenCalledOnce();
  });

  it('releases the claim and does not cache 4xx responses', async () => {
    const handler = vi.fn().mockResolvedValue(
      NextResponse.json({ error: 'Bad' }, { status: 400 })
    );

    const res = await withIdempotency(makeRequest('key-4'), handler);

    expect(res.status).toBe(400);
    expect(mockUpdateOne).not.toHaveBeenCalled();
    expect(mockDeleteOne).toHaveBeenCalledOnce();
  });

  it('releases the claim when response body is not JSON-serialisable', async () => {
    const handler = vi.fn().mockResolvedValue(new NextResponse('not json', { status: 200 }));

    await withIdempotency(makeRequest('key-5'), handler);

    expect(mockUpdateOne).not.toHaveBeenCalled();
    expect(mockDeleteOne).toHaveBeenCalledOnce();
  });

  it('logs and releases the claim when caching the response fails', async () => {
    mockUpdateOne.mockRejectedValue(new Error('write failed'));
    const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

    const res = await withIdempotency(makeRequest('key-write-fail'), handler);

    expect(res.status).toBe(200);
    expect(mockDeleteOne).toHaveBeenCalledOnce();
    expect(mockLoggerError).toHaveBeenCalledOnce();
  });

  it('releases the claim when the handler throws', async () => {
    const handler = vi.fn().mockRejectedValue(new Error('boom'));

    await expect(withIdempotency(makeRequest('key-throw'), handler)).rejects.toThrow('boom');

    expect(mockDeleteOne).toHaveBeenCalledOnce();
  });

  describe('tenant scoping', () => {
    it('scopes the cache claim by schoolId, userId and route', async () => {
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      await withIdempotency(makeRequest('key-6', '/api/students'), handler);

      // The claim must never be keyed by the client-supplied key alone —
      // that was a cross-tenant response replay.
      const lookup = mockFindOneAndUpdate.mock.calls[0][0];
      expect(lookup.schoolId.toString()).toBe(SCHOOL_A);
      expect(lookup.userId.toString()).toBe(USER_A);
      expect(lookup.route).toBe('/api/students');
      expect(lookup.key).toBe('key-6');
    });

    it('stores schoolId with the cached response', async () => {
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      await withIdempotency(makeRequest('key-7'), handler);

      const claim = mockFindOneAndUpdate.mock.calls[0];
      expect(claim[0].schoolId.toString()).toBe(SCHOOL_A);
      expect(mockUpdateOne.mock.calls[0][0].schoolId.toString()).toBe(SCHOOL_A);
    });

    it('does not serve a cache entry belonging to a different tenant', async () => {
      // Tenant B replays a key that tenant A already used. The claim is
      // scoped, so it must miss rather than return A's body.
      mockGetServerSession.mockReturnValue(
        sessionFor('00000000000000000000000c', '00000000000000000000000d')
      );
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ mine: true }));

      const res = await withIdempotency(makeRequest('key-6', '/api/students'), handler);

      const lookup = mockFindOneAndUpdate.mock.calls[0][0];
      expect(lookup.schoolId.toString()).toBe('00000000000000000000000c');
      expect((await res.json()).mine).toBe(true);
      expect(handler).toHaveBeenCalledOnce();
    });

    it('does not reuse an entry cached for a different route', async () => {
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      await withIdempotency(makeRequest('key-8', '/api/staff'), handler);

      expect(mockFindOneAndUpdate.mock.calls[0][0].route).toBe('/api/staff');
    });

    it('skips caching entirely when the session has no tenant', async () => {
      mockGetServerSession.mockReturnValue(
        Promise.resolve({ user: { id: 'x', schoolId: undefined, role: 'SUPER_ADMIN' } } as never)
      );
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      const res = await withIdempotency(makeRequest('key-9'), handler);

      expect(handler).toHaveBeenCalledOnce();
      expect(mockFindOneAndUpdate).not.toHaveBeenCalled();
      expect((await res.json()).ok).toBe(true);
    });

    it('skips caching when there is no session at all', async () => {
      mockGetServerSession.mockReturnValue(Promise.resolve(null as never));
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      const res = await withIdempotency(makeRequest('key-10'), handler);

      expect(handler).toHaveBeenCalledOnce();
      expect(mockFindOneAndUpdate).not.toHaveBeenCalled();
      expect((await res.json()).ok).toBe(true);
    });
  });
});
