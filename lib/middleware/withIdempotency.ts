import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/connect';
import IdempotencyCache from '@/lib/models/IdempotencyCache';

export async function withIdempotency(
  request: NextRequest,
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  const key = request.headers.get('Idempotency-Key');
  if (!key) return handler();

  await connectDB();

  const cached = await IdempotencyCache.findOne({ key }).lean();
  if (cached) {
    return NextResponse.json(cached.response, { status: cached.status });
  }

  const response = await handler();

  if (response.status >= 200 && response.status < 500) {
    try {
      const body = await response.clone().json();
      await IdempotencyCache.create({
        key,
        response: body,
        status: response.status,
        expiresAt: new Date(Date.now() + 86_400_000),
      });
    } catch {
      // Response body not JSON-serialisable — skip caching
    }
  }

  return response;
}
