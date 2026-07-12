import { NextRequest, NextResponse } from 'next/server';
import { apiNotFound, apiForbidden } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const RESERVED_SUBDOMAINS = new Set(['www', 'app', 'admin']);

// Two-part hosting domains where the project gets its own subdomain.
// e.g. project.vercel.app → main app, slug.project.vercel.app → tenant.
const TWO_PART_PLATFORMS = ['vercel.app', 'onrender.com'];

export function parseSubdomain(host: string): string | null {
  if (!host) return null;
  const hostname = host.split(':')[0];
  const parts = hostname.split('.');

  // Local dev: slug.localhost is a subdomain
  if (parts.length === 2 && parts[1] === 'localhost') return parts[0];

  // For platforms where the base domain is 2 parts (e.g. vercel.app):
  //   3 parts = project.vercel.app       → main app, no tenant slug
  //   4+ parts = slug.project.vercel.app → tenant subdomain
  if (parts.length >= 2) {
    const suffix = parts.slice(-2).join('.');
    if (TWO_PART_PLATFORMS.includes(suffix)) {
      if (parts.length === 3) return null;  // project.vercel.app
      if (parts.length >= 4) return parts[0]; // slug.project.vercel.app
    }
  }

  // Custom domain (e.g. educore.com):
  //   2 parts = apex domain (no tenant)
  //   3+ parts = subdomain → first part is tenant slug
  if (parts.length >= 3) return parts[0];

  return null;
}

type Fetcher = typeof globalThis.fetch;

export async function resolveTenant(
  request: NextRequest,
  fetcher: Fetcher = globalThis.fetch
): Promise<NextResponse> {
  const host = request.headers.get('host') ?? '';
  const slug = parseSubdomain(host) ?? request.nextUrl.searchParams.get('slug');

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