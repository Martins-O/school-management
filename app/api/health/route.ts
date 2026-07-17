import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { logger } from '@/lib/logger';

const SERVICE = 'school-management';
const VERSION = process.env.npm_package_version ?? '0.1.0';

const startedAt = Date.now();

export async function GET(request: NextRequest) {
  const probe = request.nextUrl.searchParams.get('probe');

  const base = {
    status: 'ok',
    service: SERVICE,
    version: VERSION,
    timestamp: new Date().toISOString(),
    uptime: Math.round((Date.now() - startedAt) / 1000),
  };

  if (probe === 'db') {
    return probeDb(base);
  }

  return NextResponse.json({ success: true, data: base });
}

async function probeDb(base: Record<string, unknown>) {
  try {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      return NextResponse.json(
        {
          success: false,
          data: { ...base, status: 'degraded', db: 'disconnected' },
        },
        { status: 503 }
      );
    }

    await mongoose.connection.db.admin().ping();

    return NextResponse.json({
      success: true,
      data: { ...base, db: 'connected' },
    });
  } catch (error) {
    logger.error('health', 'db probe failed', error);
    return NextResponse.json(
      {
        success: false,
        data: { ...base, status: 'degraded', db: 'unreachable' },
      },
      { status: 503 }
    );
  }
}
