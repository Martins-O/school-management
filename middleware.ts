import { NextRequest, NextResponse } from 'next/server'
import { resolveTenant, parseSubdomain, RESERVED_SUBDOMAINS } from './lib/middleware/resolveTenant'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/api/internal') ||
    pathname.startsWith('/api/onboarding') ||
    pathname.startsWith('/api/health') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon')
  ) {
    return NextResponse.next()
  }

  // On school subdomains, redirect root '/' to '/dashboard'
  // so users don't see the marketing landing page
  const host = request.headers.get('host') ?? ''
  const slug = parseSubdomain(host) ?? request.nextUrl.searchParams.get('slug')
  if (slug && !RESERVED_SUBDOMAINS.has(slug) && pathname === '/') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return resolveTenant(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}