import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    readonly headers: Headers;
    readonly nextUrl: URL;
    readonly url: string;

    constructor(input: string, init?: RequestInit & { headers?: Record<string, string> }) {
      this.url = input;
      this.nextUrl = new URL(input);
      this.headers = new Headers(init?.headers);
    }
  },
  NextResponse: {
    next: vi.fn((init?: { request?: { headers?: Headers } }) => {
      const headers = init?.request?.headers ?? new Headers();
      return {
        status: 200,
        body: null,
        headers,
      };
    }),
    json: vi.fn((body: unknown, init?: ResponseInit) => ({
      status: init?.status ?? 200,
      body,
      json: async () => body,
    })),
  },
}));

import { NextRequest, NextResponse } from 'next/server';
import { parseSubdomain, resolveTenant } from './resolveTenant';

function mockRequest(url: string, host?: string): NextRequest {
  const headers: Record<string, string> = {};
  if (host) headers.host = host;
  return new NextRequest(url, { headers });
}

describe('parseSubdomain', () => {
  it('extracts slug from subdomain on localhost', () => {
    expect(parseSubdomain('greenfield.localhost:3000')).toBe('greenfield');
  });

  it('extracts slug from subdomain on production domain', () => {
    expect(parseSubdomain('greenfield.schools.com')).toBe('greenfield');
  });

  it('returns null for bare localhost', () => {
    expect(parseSubdomain('localhost:3000')).toBeNull();
  });

  it('returns null for apex domain', () => {
    expect(parseSubdomain('schools.com')).toBeNull();
  });

  it('returns www as subdomain from www.schools.com', () => {
    expect(parseSubdomain('www.schools.com')).toBe('www');
  });

  it('returns app as subdomain from app.schools.com', () => {
    expect(parseSubdomain('app.schools.com')).toBe('app');
  });

  it('returns null for empty string', () => {
    expect(parseSubdomain('')).toBeNull();
  });

  it('handles deep subdomains', () => {
    expect(parseSubdomain('a.b.c.schools.com')).toBe('a');
  });
});

describe('resolveTenant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns pass-through for www subdomain', async () => {
    const fetcher = vi.fn();
    const request = mockRequest('http://www.localhost:3000/', 'www.localhost:3000');
    const result = await resolveTenant(request, fetcher);
    // Since NextRequest / NextResponse returns standard next response
    expect(result.status).toBe(200);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('returns pass-through for app subdomain', async () => {
    const fetcher = vi.fn();
    const request = mockRequest('http://app.localhost:3000/', 'app.localhost:3000');
    const result = await resolveTenant(request, fetcher);
    expect(result.status).toBe(200);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('returns pass-through when no host header', async () => {
    const fetcher = vi.fn();
    const request = mockRequest('http://localhost:3000/');
    const result = await resolveTenant(request, fetcher);
    expect(result.status).toBe(200);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('returns pass-through for bare localhost', async () => {
    const fetcher = vi.fn();
    const request = mockRequest('http://localhost:3000/', 'localhost:3000');
    const result = await resolveTenant(request, fetcher);
    expect(result.status).toBe(200);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('attaches schoolId for valid tenant', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const fetcher = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ schoolId: fakeId }),
    } as Response);

    const request = mockRequest('http://greenfield.localhost:3000/', 'greenfield.localhost:3000');
    const result = await resolveTenant(request, fetcher);

    expect(result).not.toBeNull();
    expect(fetcher).toHaveBeenCalledOnce();

    const calledUrl = new URL(fetcher.mock.calls[0][0] as string);
    expect(calledUrl.pathname).toBe('/api/internal/resolve-school');
    expect(calledUrl.searchParams.get('slug')).toBe('greenfield');
  });

  it('returns 404 for unknown tenant', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({}),
    } as Response);

    const request = mockRequest('http://unknown.localhost:3000/', 'unknown.localhost:3000');
    const result = await resolveTenant(request, fetcher);

    expect(result).not.toBeNull();
    expect(fetcher).toHaveBeenCalledOnce();
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Unknown tenant' }),
      expect.objectContaining({ status: 404 })
    );
  });

  it('handles fetch network error as unknown tenant', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error('Network error'));

    const request = mockRequest('http://failing.localhost:3000/', 'failing.localhost:3000');
    const result = await resolveTenant(request, fetcher);

    expect(result).not.toBeNull();
    expect(fetcher).toHaveBeenCalledOnce();
    expect(NextResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, error: 'Unknown tenant' }),
      expect.objectContaining({ status: 404 })
    );
  });
});
