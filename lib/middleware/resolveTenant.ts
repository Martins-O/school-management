import { NextRequest, NextResponse } from 'next/server';
import { apiNotFound, apiForbidden } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const RESERVED_SUBDOMAINS = new Set(['www', 'app', 'admin']);

// Two-part hosting domains where the project gets its own subdomain.
// e.g. project.vercel.app → main app, slug.project.vercel.app → tenant.
const TWO_PART_PLATFORMS = ['vercel.app', 'onrender.com'];

function isIpAddress(host: string): boolean {
  const hostname = host.split(':')[0];
  // IPv6
  if (hostname.includes(':')) return true;
  const parts = hostname.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^\d+$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function isPrivateIp(ip: string): boolean {
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return false;
  const [a, b] = ip.split('.').map(Number);
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 127) return true;
  return false;
}

export function parseSubdomain(host: string): string | null {
  if (!host) return null;
  const hostname = host.split(':')[0];
  // IP addresses have no tenant subdomain; the slug must come from the query
  // string (e.g. when developing against a LAN IP for mobile access).
  if (isIpAddress(host)) return null;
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

/**
 * Whether `hostname` is one of *our own* hosts.
 *
 * This is a security boundary, not cosmetic. `resolveTenant` forwards
 * `INTERNAL_API_TOKEN` to the host it resolves, so an attacker-controlled
 * `Host` header would otherwise exfiltrate that token and open an SSRF into
 * the private network. Only hosts we control may be dialled.
 */
export function isAllowedHost(hostname: string): boolean {
  const host = hostname.split(':')[0].toLowerCase();
  if (!host) return false;

  // Loopback / local development.
  if (host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1') {
    return true;
  }

  // Development only: allow private LAN IPs so the dev server can be reached
  // from mobile devices on the same network. Never allowed in production, to
  // keep the SSRF guard intact.
  if (process.env.NODE_ENV === 'development') {
    if (isPrivateIp(host)) return true;
  }

  // The configured production platform domain and any of its subdomains.
  const platformDomain = process.env.NEXT_PUBLIC_APP_DOMAIN?.split(':')[0].toLowerCase();
  if (platformDomain && (host === platformDomain || host.endsWith(`.${platformDomain}`))) {
    return true;
  }

  // Hosted preview domains (Vercel / Render) — same trust boundary as production.
  if (host === 'vercel.app' || host.endsWith('.vercel.app')) return true;
  if (host === 'onrender.com' || host.endsWith('.onrender.com')) return true;

  return false;
}

type Fetcher = typeof globalThis.fetch;

export async function resolveTenant(
  request: NextRequest,
  fetcher: Fetcher = globalThis.fetch,
  extraRequestHeaders?: Headers
): Promise<NextResponse> {
  const host = request.headers.get('host') ?? '';
  const slug = parseSubdomain(host) ?? request.nextUrl.searchParams.get('slug');

  if (!slug || RESERVED_SUBDOMAINS.has(slug)) {
    // Pass the request through, but drop any client-supplied `x-school-id`.
    // Downstream handlers read tenant scope from the session, so a header
    // smuggled in by the caller must never reach them (AGENTS.md §3.3).
    const headers = new Headers(extraRequestHeaders ?? request.headers);
    headers.delete('x-school-id');
    return NextResponse.next({ request: { headers } });
  }

  // Refuse to dial anything we do not own. Must happen before the fetch.
  if (!isAllowedHost(host)) {
    logger.warn('middleware', 'rejected tenant resolution for untrusted host');
    return apiNotFound('Unknown tenant');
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
    const requestHeaders = new Headers(extraRequestHeaders ?? request.headers);
    requestHeaders.set('x-school-id', data.schoolId);

    return NextResponse.next({ request: { headers: requestHeaders } });
  } catch (e) {
    logger.error('middleware', 'resolveTenant failed', e);
    return apiNotFound('Unknown tenant');
  }
}