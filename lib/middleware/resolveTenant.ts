import { NextRequest, NextResponse } from 'next/server';
import { apiNotFound, apiForbidden } from '@/lib/api/response';
import { logger } from '@/lib/logger';

const RESERVED_SUBDOMAINS = new Set(['www', 'app', 'admin']);

// Domains where a 3-part hostname is the base app, not a tenant subdomain.
const BASE_DOMAINS = ['vercel.app', 'onrender.com', 'localhost'];

export function parseSubdomain(host: string): string | null {
  if (!host) return null;
  const hostname = host.split(':')[0];
  const parts = hostname.split('.');

  // Local dev: slug.localhost is a subdomain
  if (parts.length === 2 && parts[1] === 'localhost') return parts[0];

  // For *.vercel.app, *.onrender.com — the first part is the project name,
  // not a school slug. No subdomain detected.
  if (parts.length >= 3) {
    const tld = parts.slice(-2).join('.');
    if (BASE_DOMAINS.includes(tld)) return null;
  }

  // 3+ parts on a custom domain: treat first part as tenant slug
  if (parts.length >= 3) return parts[0];

  return null;
}

type Fetcher = typeof globalThis.fetch;

export async function resolveTenant(
  request: NextRequest,
  fetcher: Fetcher = globalThis.fetch
): Promise<NextResponse> {
  const host = request.headers.get('host') ?? '';
  const slug = parseSubdomain(host);

  if (!slug || RESERVED_SUBDOMAINS.has(slug)) {
    return NextResponse.next();
  }

  try {
    const resolveUrl = new URL('/api/internal/resolve-school', `http://${host}`);
    resolveUrl.searchParams.set('slug', slug);

    const res = await fetcher(resolveUrl, {
      signal: AbortSignal.timeout(3000),
      headers: { 'x-internal-token': process.env.INTERNAL_API_TOKEN ?? '' },
    });

    if (res.status === 403) {
      return apiForbidden('This school has been deactivated');
    }
    if (!res.ok) {
      return apiNotFound('Unknown tenant');
    }

    const data = await res.json();
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-school-id', data.schoolId);

    return NextResponse.next({ request: { headers: requestHeaders } });
  } catch (e) {
    logger.error('middleware', 'resolveTenant failed', e);
    return apiNotFound('Unknown tenant');
  }
}