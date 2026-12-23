import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import IdempotencyCache from '@/lib/models/IdempotencyCache';
import { authOptions } from '@/lib/auth/authOptions';
import type { Session } from 'next-auth';

const TTL_MS = 86_400_000;
// A pending claim older than this is treated as abandoned (for example, the
// process died mid-request) and can be taken over by a retry.
const CLAIM_TIMEOUT_MS = 5 * 60_000;

interface ClaimScope {
  schoolId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId | null;
  route: string;
  key: string;
}

function conflictResponse() {
  return NextResponse.json(
    { success: false, error: 'A request with this Idempotency-Key is already in progress', code: 'IDEMPOTENCY_IN_PROGRESS' },
    { status: 409 }
  );
}

function cachedResponse(entry: { response?: unknown; status: number }) {
  return NextResponse.json(entry.response, { status: entry.status });
}

function isClaimedEntry(entry: { status?: number } | null | undefined): boolean {
  return !!entry && typeof entry.status === 'number' && entry.status >= 200;
}

async function releaseClaim(scope: ClaimScope): Promise<void> {
  try {
    await IdempotencyCache.deleteOne(scope);
  } catch (error) {
    logger.error('idempotency', 'Failed to release claim', error);
  }
}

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
 * The claim is inserted atomically with an upsert before the handler runs. Two
 * concurrent requests with the same key can no longer both execute the handler:
 * the unique index lets exactly one claim win, and the other gets 409 (or the
 * cached response once the first one finishes). A stale pending claim is taken
 * over so a crashed request cannot block the key until the TTL expires.
 *
 * Only 2xx responses are cached. A 4xx response means the handler rejected the
 * request before any side effect, so the client can fix the request and retry
 * with the same key instead of getting the old error back.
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

  const scope: ClaimScope = {
    schoolId: new mongoose.Types.ObjectId(schoolId),
    userId: userId ? new mongoose.Types.ObjectId(userId) : null,
    route: request.nextUrl.pathname,
    key: clientKey,
  };

  await connectDB();

  const now = new Date();
  const staleBefore = new Date(now.getTime() - CLAIM_TIMEOUT_MS);

  try {
    // The filter matches only a missing document or an abandoned pending
    // claim. A completed entry, or a fresh pending claim, does not match, so
    // the upsert hits the unique index and raises E11000.
    await IdempotencyCache.findOneAndUpdate(
      {
        ...scope,
        status: { $lt: 200 },
        updatedAt: { $lte: staleBefore },
      },
      {
        $set: {
          response: null,
          status: 0,
          expiresAt: new Date(now.getTime() + TTL_MS),
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      const existing = await IdempotencyCache.findOne(scope).lean();
      if (isClaimedEntry(existing)) return cachedResponse(existing!);
      return conflictResponse();
    }
    throw error;
  }

  let response: NextResponse;
  try {
    response = await handler(session);
  } catch (error) {
    // Release the claim so the client can retry after a crash.
    await releaseClaim(scope);
    throw error;
  }

  if (response.status >= 200 && response.status < 300) {
    let body: unknown;
    let hasBody = false;
    try {
      body = await response.clone().json();
      hasBody = true;
    } catch {
      // Response body not JSON-serialisable — fall through and release the claim.
    }

    if (hasBody) {
      try {
        await IdempotencyCache.updateOne(scope, {
          $set: { response: body, status: response.status },
        });
        return response;
      } catch (error) {
        logger.error('idempotency', 'Failed to cache response', error);
      }
    }
  }

  await releaseClaim(scope);
  return response;
}
