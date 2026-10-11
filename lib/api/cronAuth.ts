import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

/**
 * Guard for internal endpoints (`/api/cron/*`, `/api/internal/*`).
 *
 * Vercel Cron invokes a configured path with **GET** and authenticates with
 * `Authorization: Bearer $CRON_SECRET`. The cron routes instead required
 * `x-internal-token` against `INTERNAL_API_TOKEN` and only exported `POST`.
 * Both halves were wrong, so every scheduled invocation failed — first with
 * 405, then would have failed 403 — meaning fee-overdue reminders, attendance
 * checks and timetable reminders have never run in production.
 *
 * Two secrets are accepted so the routes stay usable from a manual runner or a
 * different scheduler as well as from Vercel:
 *   - `CRON_SECRET` via `Authorization: Bearer` (the Vercel convention)
 *   - `INTERNAL_API_TOKEN` via `x-internal-token` (middleware -> resolve-school)
 *
 * Fails closed: if neither secret is configured the request is refused rather
 * than treated as unauthenticated-but-allowed.
 */

/** Length-safe, constant-time string comparison. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyCronRequest(request: NextRequest): NextResponse | null {
  const cronSecret = process.env.CRON_SECRET;
  const internalToken = process.env.INTERNAL_API_TOKEN;

  if (!cronSecret && !internalToken) {
    // Neither secret configured — refuse rather than allow.
    return NextResponse.json(
      { success: false, error: 'Cron endpoints are not configured' },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get('authorization') ?? '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const internal = request.headers.get('x-internal-token') ?? '';

  const authorisedByCron = Boolean(cronSecret && bearer && safeEqual(bearer, cronSecret));
  const authorisedByInternal = Boolean(
    internalToken && internal && safeEqual(internal, internalToken)
  );

  if (!authorisedByCron && !authorisedByInternal) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  return null;
}