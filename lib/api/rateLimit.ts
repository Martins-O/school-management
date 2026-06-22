import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db/connect';
import RateLimit from '@/lib/models/RateLimit';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;

const store = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1'
  );
}

export function rateLimit(request: NextRequest, max: number = MAX_REQUESTS): NextResponse | null {
  const key = getClientIp(request);
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return null;
  }

  if (entry.count >= max) {
    return NextResponse.json(
      { success: false, error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }

  entry.count++;
  return null;
}

export async function rateLimitDb(request: NextRequest, max: number): Promise<NextResponse | null> {
  const key = getClientIp(request);
  const now = new Date();

  await connectDB();

  await RateLimit.deleteMany({ resetAt: { $lte: now } });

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
