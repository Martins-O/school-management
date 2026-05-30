import { NextRequest, NextResponse } from 'next/server';
import { apiNotFound, apiForbidden } from '@/lib/api/response';

const RESERVED_SUBDOMAINS = new Set(['www', 'app']);

export function parseSubdomain(host: string): string | null {
  if (!host) return null;

  const hostname = host.split(':')[0];
  const parts = hostname.split('.');

  if (parts.length >= 3) return parts[0];

  if (parts.length === 2 && parts[1] === 'localhost') return parts[0];

  return null;
}

type Fetcher = typeof globalThis.fetch;

export async function resolveTenant(
  request: NextRequest,
  fetcher: Fetcher = globalThis.fetch
): Promise<NextResponse | null> {
  const host = request.headers.get('host');
  if (!host) return null;

  const slug = parseSubdomain(host);
  if (!slug || RESERVED_SUBDOMAINS.has(slug)) return null;

  try {
    const resolveUrl = new URL('/api/internal/resolve-school', `http://${host}`);
    resolveUrl.searchParams.set('slug', slug);

    const res = await fetcher(resolveUrl);

    if (res.status === 403) {
      return apiForbidden('This school has been deactivated');
    }

    if (!res.ok) {
      return apiNotFound('Unknown tenant');
    }

    const data = await res.json();

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-school-id', data.schoolId);

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  } catch {
    return apiNotFound('Unknown tenant');
  }
}
