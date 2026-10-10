import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/connect';
import RateLimit from '@/lib/models/RateLimit';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;
/**
 * Cap on in-memory limiter entries. Without this, an attacker rotating
 * `X-Forwarded-For` inserted one permanent entry per request and grew the
 * heap without bound.
 */
const MAX_TRACKED_KEYS = 10_000;

const store = new Map<string, { count: number; resetAt: number }>();
const tenantStore = new Map<string, { count: number; resetAt: number }>();

/**
 * Resolve the client IP for rate-limiting purposes.
 *
 * `X-Forwarded-For` is attacker-controlled unless a trusted proxy strips it.
 * We previously took `split(',')[0]` — the *client-supplied* first entry — so
 * rotating the header produced a fresh bucket per request and defeated every
 * limit (login brute force, refresh-token brute force, tenant creation).
 *
 * `TRUSTED_PROXY_COUNT` is the number of proxies in front of this app that
 * append to XFF. The last entry is the one written by our own infrastructure
 * and is therefore the only value we can trust. Set it in the environment for
 * your deployment (1 for a single reverse proxy / CDN in front of the app).
 */
function getClientIp(request: NextRequest): string {
  const hops = Number.parseInt(process.env.TRUSTED_PROXY_COUNT ?? '', 10);
  const trustedProxyCount = Number.isFinite(hops) && hops > 0 ? hops : 0;

  const platformIp = (request as NextRequest & { ip?: string }).ip;

  if (trustedProxyCount > 0) {
    const chain = (request.headers.get('x-forwarded-for') ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (chain.length >= trustedProxyCount) {
      return chain[chain.length - trustedProxyCount] ?? chain[chain.length - 1]!;
    }
  }

  if (platformIp) return platformIp;

  // Fallback for self-hosted deployments that only set X-Real-IP. Unlike
  // X-Forwarded-For this header is overwritten (not appended) by the proxy, so
  // a client cannot supply a forged chain here.
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  return '127.0.0.1';
}

/**
 * Increment a fixed-window counter, evicting expired entries so the map cannot
 * grow without bound.
 */
function hit(map: Map<string, { count: number; resetAt: number }>, key: string, max: number): boolean {
  const now = Date.now();

  if (map.size >= MAX_TRACKED_KEYS) {
    map.forEach((v, k) => {
      if (now > v.resetAt) map.delete(k);
    });
    // Still full after purging expired entries — drop the oldest to bound memory.
    if (map.size >= MAX_TRACKED_KEYS) {
      const oldest = map.keys().next();
      if (!oldest.done) map.delete(oldest.value);
    }
  }

  const entry = map.get(key);

  if (!entry || now > entry.resetAt) {
    map.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  if (entry.count >= max) return true;

  entry.count++;
  return false;
}

export function rateLimit(request: NextRequest, max: number = MAX_REQUESTS): NextResponse | null {
  if (hit(store, getClientIp(request), max)) {
    return NextResponse.json(
      { success: false, error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }
  return null;
}

export async function rateLimitDb(request: NextRequest, max: number): Promise<NextResponse | null> {
  const key = getClientIp(request);
  const now = new Date();

  await connectDB();

  // Expired rows are removed by the TTL index on `expiresAt`; sweeping them here
  // on every request was a full-collection write on the auth hot path.
  const existing = await RateLimit.findOne({ key, resetAt: { $gt: now } });

  if (!existing) {
    await RateLimit.create({
      key,
      count: 1,
      resetAt: new Date(now.getTime() + WINDOW_MS),
    });
    return null;
  }

  if (existing.count >= max) {
    return NextResponse.json(
      { success: false, error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }

  existing.count++;
  await existing.save();
  return null;
}

export function tenantRateLimit(
  schoolId: string,
  max: number = MAX_REQUESTS
): NextResponse | null {
  if (!schoolId) return null;

  if (hit(tenantStore, `tenant:${schoolId}`, max)) {
    return NextResponse.json(
      {
        success: false,
        error: 'School rate limit exceeded. Please try again later.',
        code: 'TENANT_RATE_LIMIT',
      },
      { status: 429 }
    );
  }
  return null;
}

export async function tenantRateLimitDb(
  schoolId: string,
  max: number = MAX_REQUESTS
): Promise<NextResponse | null> {
  if (!schoolId) return null;

  const key = `tenant:${schoolId}`;
  const now = new Date();

  await connectDB();

  const existing = await RateLimit.findOne({ key, resetAt: { $gt: now } });

  if (!existing) {
    await RateLimit.create({
      key,
      count: 1,
      resetAt: new Date(now.getTime() + WINDOW_MS),
    });
    return null;
  }

  if (existing.count >= max) {
    return NextResponse.json(
      {
        success: false,
        error: 'School rate limit exceeded. Please try again later.',
        code: 'TENANT_RATE_LIMIT',
      },
      { status: 429 }
    );
  }

  existing.count++;
  await existing.save();
  return null;
}