import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { decode } from 'next-auth/jwt';
import { NextRequest } from 'next/server';
import { getRefreshTokenMaxAge } from '@/lib/auth/refreshToken';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/api/rateLimit';

const handler = NextAuth(authOptions);

type NextAuthRouteContext = { params: Promise<{ nextauth: string[] }> };

export async function GET(request: NextRequest, context: NextAuthRouteContext) {
  return handler(request, { params: await context.params });
}

function extractCookieFromHeaders(headers: Headers, name: string): string | undefined {
  const cookies = headers.getSetCookie();
  for (const c of cookies) {
    const prefix = `${name}=`;
    if (c.startsWith(prefix)) {
      const end = c.indexOf(';');
      return c.slice(prefix.length, end === -1 ? undefined : end);
    }
  }
  return undefined;
}

export async function POST(request: NextRequest, context: NextAuthRouteContext) {
  const pathname = request.nextUrl.pathname;
  if (pathname.endsWith('/callback/credentials')) {
    const rateLimited = await rateLimit(request, 10);
    if (rateLimited) return rateLimited;
  }

  const response = await handler(request, { params: await context.params });

  if (pathname.endsWith('/callback/credentials') && 'headers' in response) {
    const sessionToken = extractCookieFromHeaders(response.headers as Headers, 'next-auth.session-token');
    if (sessionToken) {
      const secret = process.env.NEXTAUTH_SECRET;
      if (secret) {
        try {
          const decoded = await decode({ token: sessionToken, secret }) as Record<string, unknown> | null;
          const refreshToken = decoded?._refreshToken as string | undefined;
          const rememberMe = decoded?.rememberMe as boolean | undefined;
          if (refreshToken) {
            const isSecure = process.env.NODE_ENV === 'production';
            const maxAge = getRefreshTokenMaxAge(rememberMe ?? false);
            response.headers.append(
              'Set-Cookie',
              `next-auth.refresh-token=${refreshToken}; Path=/; HttpOnly; ${isSecure ? 'Secure; ' : ''}SameSite=Lax; Max-Age=${maxAge}`
            );
          }
        } catch (e) {
          logger.error('nextauth', 'Failed to set refresh cookie', e);
        }
      }
    }
  }

  return response;
}
