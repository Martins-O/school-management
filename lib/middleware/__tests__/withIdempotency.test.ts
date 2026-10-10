import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockFindOne, mockCreate, mockGetServerSession } = vi.hoisted(() => ({
  mockFindOne: vi.fn(),
  mockCreate: vi.fn(),
  mockGetServerSession: vi.fn(),
}));

vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));
vi.mock('@/lib/models/IdempotencyCache', () => ({
  default: { findOne: mockFindOne, create: mockCreate },
}));
vi.mock('next-auth', () => ({ getServerSession: mockGetServerSession }));

import { NextRequest, NextResponse } from 'next/server';
import { withIdempotency } from '../withIdempotency';

function chainResult(value: unknown) {
  return { lean: vi.fn().mockResolvedValue(value) };
}

const SCHOOL_A = '00000000000000000000000a';
const USER_A = '00000000000000000000000b';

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
  });

  it('calls handler directly when no Idempotency-Key header', async () => {
    const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

    const res = await withIdempotency(makeRequest(), handler);

    expect(handler).toHaveBeenCalledOnce();
    expect(mockFindOne).not.toHaveBeenCalled();
    expect((await res.json()).ok).toBe(true);
  });

  it('returns cached response when key exists', async () => {
    mockFindOne.mockReturnValue(chainResult({ response: { cached: true }, status: 200 }));
    const handler = vi.fn();

    const res = await withIdempotency(makeRequest('key-1'), handler);

    expect(handler).not.toHaveBeenCalled();
    expect((await res.json()).cached).toBe(true);
  });

  it('stores response in cache on cache miss for 2xx', async () => {
    mockFindOne.mockReturnValue(chainResult(null));
    mockCreate.mockResolvedValueOnce({});
    const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }, { status: 200 }));

    const res = await withIdempotency(makeRequest('key-2'), handler);

    expect(handler).toHaveBeenCalledOnce();
    expect(mockCreate).toHaveBeenCalledOnce();
    const call = mockCreate.mock.calls[0][0];
    expect(call.key).toBe('key-2');
    expect(call.response).toEqual({ ok: true });
    expect(call.status).toBe(200);
    expect(call.expiresAt).toBeInstanceOf(Date);
    expect(call.expiresAt.getTime()).toBeGreaterThan(Date.now() + 86_000_000);
    expect((await res.json()).ok).toBe(true);
  });

  it('does not cache 5xx responses', async () => {
    mockFindOne.mockReturnValue(chainResult(null));
    const handler = vi.fn().mockResolvedValue(
      new NextResponse('Server Error', { status: 500 })
    );

    await withIdempotency(makeRequest('key-3'), handler);

    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('caches 4xx responses', async () => {
    mockFindOne.mockReturnValue(chainResult(null));
    const handler = vi.fn().mockResolvedValue(
      NextResponse.json({ error: 'Bad' }, { status: 400 })
    );

    await withIdempotency(makeRequest('key-4'), handler);

    expect(mockCreate).toHaveBeenCalledOnce();
  });

  it('skips caching when response body is not JSON-serialisable', async () => {
    mockFindOne.mockReturnValue(chainResult(null));
    const handler = vi.fn().mockResolvedValue(new NextResponse('not json', { status: 200 }));

    await withIdempotency(makeRequest('key-5'), handler);

    expect(mockCreate).not.toHaveBeenCalled();
  });

  describe('tenant scoping', () => {
    it('scopes the cache lookup by schoolId, userId and route', async () => {
      mockFindOne.mockReturnValue(chainResult(null));
      mockCreate.mockResolvedValueOnce({});
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      await withIdempotency(makeRequest('key-6', '/api/students'), handler);

      // The lookup must never be keyed by the client-supplied key alone —
      // that was a cross-tenant response replay.
      const lookup = mockFindOne.mock.calls[0][0];
      expect(lookup.schoolId.toString()).toBe(SCHOOL_A);
      expect(lookup.userId.toString()).toBe(USER_A);
      expect(lookup.route).toBe('/api/students');
      expect(lookup.key).toBe('key-6');
    });

    it('stores schoolId with the cached response', async () => {
      mockFindOne.mockReturnValue(chainResult(null));
      mockCreate.mockResolvedValueOnce({});
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      await withIdempotency(makeRequest('key-7'), handler);

      expect(mockCreate.mock.calls[0][0].schoolId.toString()).toBe(SCHOOL_A);
    });

    it('does not serve a cache entry belonging to a different tenant', async () => {
      // Tenant B replays a key that tenant A already used. The lookup is
      // scoped, so it must miss rather than return A's body.
      mockFindOne.mockReturnValue(chainResult(null));
      mockCreate.mockResolvedValueOnce({});
      mockGetServerSession.mockReturnValue(
        sessionFor('00000000000000000000000c', '00000000000000000000000d')
      );
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ mine: true }));

      const res = await withIdempotency(makeRequest('key-6', '/api/students'), handler);

      const lookup = mockFindOne.mock.calls[0][0];
      expect(lookup.schoolId.toString()).toBe('00000000000000000000000c');
      expect((await res.json()).mine).toBe(true);
      expect(handler).toHaveBeenCalledOnce();
    });

    it('does not reuse an entry cached for a different route', async () => {
      mockFindOne.mockReturnValue(chainResult(null));
      mockCreate.mockResolvedValueOnce({});
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      await withIdempotency(makeRequest('key-8', '/api/staff'), handler);

      expect(mockFindOne.mock.calls[0][0].route).toBe('/api/staff');
    });

    it('skips caching entirely when the session has no tenant', async () => {
      mockGetServerSession.mockReturnValue(
        Promise.resolve({ user: { id: 'x', schoolId: undefined, role: 'SUPER_ADMIN' } } as never)
      );
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      const res = await withIdempotency(makeRequest('key-9'), handler);

      expect(handler).toHaveBeenCalledOnce();
      expect(mockFindOne).not.toHaveBeenCalled();
      expect(mockCreate).not.toHaveBeenCalled();
      expect((await res.json()).ok).toBe(true);
    });

    it('skips caching when there is no session at all', async () => {
      mockGetServerSession.mockReturnValue(Promise.resolve(null as never));
      const handler = vi.fn().mockResolvedValue(NextResponse.json({ ok: true }));

      const res = await withIdempotency(makeRequest('key-10'), handler);

      expect(handler).toHaveBeenCalledOnce();
      expect(mockFindOne).not.toHaveBeenCalled();
      expect((await res.json()).ok).toBe(true);
    });
  });
});