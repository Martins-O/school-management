import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import connectDB from '@/lib/db/connect';
import IdempotencyCache from '@/lib/models/IdempotencyCache';
import { authOptions } from '@/lib/auth/authOptions';
import type { Session } from 'next-auth';

const TTL_MS = 86_400_000;

/**
 * Idempotency for unsafe requests.
 *
 * The cache is keyed by (schoolId, userId, route, clientKey). Previously it was
 * keyed by the raw `Idempotency-Key` header alone, so any client that guessed a
 * common key ("1", "abc", a UUID from a shared retry library) was served another
 * tenant's cached response body verbatim — including the `temporaryPassword`
 * returned by POST /api/staff. Scoping the key to the tenant and route closes
 * that leak (AGENTS.md §3.2, §11).
 *
 * The session is resolved here and handed to the handler so the caller does not
 * have to fetch it twice.
 */
export async function withIdempotency(
  request: NextRequest,
  handler: (session: Session | null) => Promise<NextResponse>
): Promise<NextResponse> {
  const clientKey = request.headers.get('Idempotency-Key');
  const session = await getServerSession(authOptions);

  if (!clientKey) return handler(session);

  const schoolId = session?.user?.schoolId;
  const userId = session?.user?.id;

  // Without a tenant we cannot scope the cache safely, so skip caching entirely
  // and let the handler apply its own auth checks. Fail closed.
  if (!schoolId) return handler(session);

  const scope = {
    schoolId: new mongoose.Types.ObjectId(schoolId),
    userId: userId ? new mongoose.Types.ObjectId(userId) : null,
    route: request.nextUrl.pathname,
    key: clientKey,
  };

  await connectDB();

  const cached = await IdempotencyCache.findOne(scope).lean();
  if (cached) {
    return NextResponse.json(cached.response, { status: cached.status });
  }

  const response = await handler(session);

  if (response.status >= 200 && response.status < 500) {
    try {
      const body = await response.clone().json();
      await IdempotencyCache.create({
        ...scope,
        response: body,
        status: response.status,
        expiresAt: new Date(Date.now() + TTL_MS),
      });
    } catch {
      // Response body not JSON-serialisable — skip caching
    }
  }

  return response;
}