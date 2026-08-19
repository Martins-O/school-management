import { NextRequest, NextResponse } from 'next/server';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const ipStore = new Map<string, RateLimitEntry>();
const CLEANUP_INTERVAL = 60_000;

let lastCleanup = Date.now();

function cleanup(): void {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;

  for (const [ip, entry] of Array.from(ipStore.entries())) {
    if (now > entry.resetAt) ipStore.delete(ip);
  }
}

export function ipRateLimit(
  ip: string,
  maxRequests: number = 100,
  windowMs: number = 60_000,
): { allowed: boolean; remaining: number; resetAt: number } {
  cleanup();

  const now = Date.now();
  const entry = ipStore.get(ip);

  if (!entry || now > entry.resetAt) {
    const resetAt = now + windowMs;
    ipStore.set(ip, { count: 1, resetAt });
    return { allowed: true, remaining: maxRequests - 1, resetAt };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  return { allowed: true, remaining: maxRequests - entry.count, resetAt: entry.resetAt };
}

export function applyRateLimitHeaders(
  response: NextResponse,
  remaining: number,
  resetAt: number,
): NextResponse {
  response.headers.set('X-RateLimit-Remaining', String(remaining));
  response.headers.set('X-RateLimit-Reset', String(Math.ceil(resetAt / 1000)));
  return response;
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

export function withIpRateLimit(
  maxRequests: number = 100,
  windowMs: number = 60_000,
) {
  return (request: NextRequest): NextResponse | null => {
    const ip = getClientIp(request);
    const { allowed, remaining, resetAt } = ipRateLimit(ip, maxRequests, windowMs);

    if (!allowed) {
      const response = NextResponse.json(
        { success: false, error: 'Too many requests', code: 'RATE_LIMITED' },
        { status: 429 },
      );
      response.headers.set('Retry-After', String(Math.ceil((resetAt - Date.now()) / 1000)));
      applyRateLimitHeaders(response, 0, resetAt);
      return response;
    }

    return null;
  };
}
