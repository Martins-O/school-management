import { NextRequest, NextResponse } from 'next/server';
import { resolveTenant } from '@/lib/middleware/resolveTenant';

export async function middleware(request: NextRequest) {
  return resolveTenant(request);
}

export const config = {
  matcher: '/api/:path*',
};
