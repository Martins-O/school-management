import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockFindOne, mockCreate } = vi.hoisted(() => ({
  mockFindOne: vi.fn(),
  mockCreate: vi.fn(),
}));

vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));
vi.mock('@/lib/models/IdempotencyCache', () => ({
  default: { findOne: mockFindOne, create: mockCreate },
}));

import { NextRequest, NextResponse } from 'next/server';
import { withIdempotency } from '../withIdempotency';

function chainResult(value: unknown) {
  return { lean: vi.fn().mockResolvedValue(value) };
}

const makeRequest = (key?: string) =>
  new NextRequest('http://localhost/api/test', {
    headers: key ? { 'Idempotency-Key': key } : undefined,
  });

describe('withIdempotency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
});
