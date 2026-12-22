import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/connect';
import RateLimit from '@/lib/models/RateLimit';
import { logger } from '@/lib/logger';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;

/**
 * Resolve the client IP for rate-limiting purposes.
 *
 * `X-Forwarded-For` is attacker-controlled unless a trusted proxy strips it.
 * `TRUSTED_PROXY_COUNT` is the number of proxies in front of this app that
 * append to XFF. The last entry is the one written by our own infrastructure
 * and is therefore the only value we can trust.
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
 * Atomically increment a shared fixed-window counter in MongoDB and return
 * whether the request is over the limit. The counter lives in the database,
 * not process memory, so the limit holds across every server instance.
 */
async function hitDb(key: string, max: number): Promise<boolean> {
  await connectDB();
  const now = new Date();
  const newResetAt = new Date(now.getTime() + WINDOW_MS);

  // One atomic pipeline upsert: increment an active window, or start a fresh
  // window when the stored one has expired. Works on the first request too.
  const updated = await RateLimit.findOneAndUpdate(
    { key },
    [
      {
        $set: {
          count: {
            $cond: [
              { $gt: ['$resetAt', now] },
              { $add: [{ $ifNull: ['$count', 0] }, 1] },
              1,
            ],
          },
          resetAt: {
            $cond: [{ $gt: ['$resetAt', now] }, '$resetAt', newResetAt],
          },
        },
      },
    ],
    { upsert: true, returnDocument: 'after', updatePipeline: true }
  ).lean();

  return ((updated as unknown as { count: number }).count ?? 0) > max;
}

function limitResponse(
  error = 'Too many requests. Please try again later.',
  code?: string
): NextResponse {
  return NextResponse.json(
    { success: false, error, ...(code ? { code } : {}) },
    { status: 429 }
  );
}

export async function rateLimit(
  request: NextRequest,
  max: number = MAX_REQUESTS
): Promise<NextResponse | null> {
  try {
    if (await hitDb(`ip:${getClientIp(request)}`, max)) {
      return limitResponse();
    }
    return null;
  } catch (error) {
    // Fail open if the shared store is unavailable: losing rate limiting is
    // better than taking every API route down with it. Auth still fails
    // closed because the database is required for the credential check.
    logger.warn('rateLimit', 'Shared rate limiter unavailable; allowing request', error);
    return null;
  }
}

/** Backwards-compatible name for the shared limiter used on auth routes. */
export async function rateLimitDb(request: NextRequest, max: number): Promise<NextResponse | null> {
  return rateLimit(request, max);
}

export async function tenantRateLimit(
  schoolId: string,
  max: number = MAX_REQUESTS
): Promise<NextResponse | null> {
  if (!schoolId) return null;

  try {
    if (await hitDb(`tenant:${schoolId}`, max)) {
      return limitResponse(
        'School rate limit exceeded. Please try again later.',
        'TENANT_RATE_LIMIT'
      );
    }
    return null;
  } catch (error) {
    logger.warn('rateLimit', 'Shared tenant rate limiter unavailable; allowing request', error);
    return null;
  }
}

export async function tenantRateLimitDb(
  schoolId: string,
  max: number = MAX_REQUESTS
): Promise<NextResponse | null> {
  return tenantRateLimit(schoolId, max);
}
