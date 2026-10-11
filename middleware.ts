import { NextRequest, NextResponse } from 'next/server'
import { resolveTenant, parseSubdomain, RESERVED_SUBDOMAINS } from './lib/middleware/resolveTenant'
import { detectRegion } from './lib/middleware/region'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const region = detectRegion(request.headers)

  if (
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/api/internal') ||
    // Scheduled jobs authenticate with CRON_SECRET and iterate every tenant by
    // design, so they must not be routed through tenant resolution.
    pathname.startsWith('/api/cron') ||
    pathname.startsWith('/api/onboarding') ||
    pathname.startsWith('/api/health') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon')
  ) {
    const response = NextResponse.next()
    response.headers.set('x-region', region.region)
    response.headers.set('x-region-country', region.country)
    response.headers.set('x-region-continent', region.continent)
    return response
  }

  const host = request.headers.get('host') ?? ''
  const slug = parseSubdomain(host) ?? request.nextUrl.searchParams.get('slug')
  if (slug && !RESERVED_SUBDOMAINS.has(slug) && pathname === '/') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  const response = await resolveTenant(request)
  response.headers.set('x-region', region.region)
  response.headers.set('x-region-country', region.country)
  response.headers.set('x-region-continent', region.continent)
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}