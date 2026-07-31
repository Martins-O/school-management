import crypto from 'crypto';

const CSRF_TOKEN_LENGTH = 32;
const CSRF_COOKIE_NAME = 'csrf-token';
const CSRF_HEADER_NAME = 'x-csrf-token';

export function generateCsrfToken(): string {
  return crypto.randomBytes(CSRF_TOKEN_LENGTH).toString('hex');
}

export function hashCsrfToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function validateCsrfToken(token: string, hashedToken: string): boolean {
  const hash = hashCsrfToken(token);
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(hashedToken));
}

export function getCsrfTokenFromRequest(headers: Headers): string | null {
  return headers.get(CSRF_HEADER_NAME);
}

export const CSRF_COOKIE_OPTIONS = {
  name: CSRF_COOKIE_NAME,
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
  maxAge: 60 * 60 * 24,
};

export function setCsrfCookie(token: string): string {
  return `${CSRF_COOKIE_OPTIONS.name}=${hashCsrfToken(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}
