import { NextRequest } from 'next/server';
import { resolveTenant } from '@/lib/middleware/resolveTenant';

export function middleware(request: NextRequest) {
  return resolveTenant(request);
}

export const config = {
  matcher: [
    '/((?!api/auth|api/internal|_next/static|_next/image|favicon.ico).*)',
  ],
};
