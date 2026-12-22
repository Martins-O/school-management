import { NextRequest, NextResponse } from 'next/server'
import { resolveTenant, parseSubdomain, RESERVED_SUBDOMAINS } from './lib/middleware/resolveTenant'
import { detectRegion } from './lib/middleware/region'
import { buildCsp, createNonce } from './lib/security/csp'

function addRegionHeaders(response: NextResponse, region: ReturnType<typeof detectRegion>): void {
  response.headers.set('x-region', region.region)
  response.headers.set('x-region-country', region.country)
  response.headers.set('x-region-continent', region.continent)
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const region = detectRegion(request.headers)

  // Per-request nonce. Next.js reads the CSP from the request headers and
  // attaches the nonce to the framework scripts it renders.
  const nonce = createNonce()
  const csp = buildCsp(nonce, process.env.NODE_ENV === 'development')
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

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
    const response = NextResponse.next({ request: { headers: requestHeaders } })
    response.headers.set('Content-Security-Policy', csp)
    addRegionHeaders(response, region)
    return response
  }

  const host = request.headers.get('host') ?? ''
  const slug = parseSubdomain(host) ?? request.nextUrl.searchParams.get('slug')
  if (slug && !RESERVED_SUBDOMAINS.has(slug) && pathname === '/') {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    const redirect = NextResponse.redirect(url)
    redirect.headers.set('Content-Security-Policy', csp)
    addRegionHeaders(redirect, region)
    return redirect
  }

  const response = await resolveTenant(request, undefined, requestHeaders)
  response.headers.set('Content-Security-Policy', csp)
  addRegionHeaders(response, region)
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
