import { NextRequest, NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import RefreshToken from '@/lib/models/RefreshToken';
import User from '@/lib/models/User';
import { generateRefreshToken, getRefreshTokenExpiry, getRefreshTokenMaxAge, ACCESS_TOKEN_MAX_AGE_SECONDS } from '@/lib/auth/refreshToken';
import { apiUnauthorized, apiTooMany, apiServerError } from '@/lib/api/response';

const RATE_LIMIT_WINDOW = 60_000;
const RATE_LIMIT_MAX = 5;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1'
  );
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(ip)) {
      return apiTooMany('Too many refresh attempts. Please try again later.');
    }

    const refreshTokenValue =
      request.cookies.get('next-auth.refresh-token')?.value ??
      (await request.json().catch(() => ({}))).refreshToken;

    if (!refreshTokenValue) {
      return apiUnauthorized('Refresh token required');
    }

    await connectDB();

    const stored = await RefreshToken.findOne({
      token: refreshTokenValue,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!stored) {
      return apiUnauthorized('Invalid or expired session');
    }

    const user = await User.findById(stored.userId).select('firstName lastName role isActive').lean();
    if (!user || !user.isActive) {
      return apiUnauthorized('User account is inactive or not found');
    }

    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) {
      logger.error('refresh', 'NEXTAUTH_SECRET is not configured');
      return apiServerError();
    }

    const newJwt = await encode({
      token: {
        userId: stored.userId.toString(),
        schoolId: stored.schoolId.toString(),
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        rememberMe: stored.rememberMe,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + ACCESS_TOKEN_MAX_AGE_SECONDS,
      },
      secret,
      maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
    });

    const newTokenValue = generateRefreshToken();
    const expiresAt = getRefreshTokenExpiry(stored.rememberMe);

    const newToken = await RefreshToken.create({
      schoolId: stored.schoolId,
      userId: stored.userId,
      token: newTokenValue,
      expiresAt,
      rememberMe: stored.rememberMe,
      userAgent: request.headers.get('user-agent') ?? undefined,
      ipAddress: ip,
    });

    stored.isRevoked = true;
    stored.revokedAt = new Date();
    (stored as any).replacedBy = newToken._id;
    await stored.save();

    const isSecure = process.env.NODE_ENV === 'production';
    const response = NextResponse.json({ success: true });
    const cookieBase = {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax' as const,
      path: '/',
    };

    response.cookies.set('next-auth.session-token', newJwt, {
      ...cookieBase,
      maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
    });
    response.cookies.set('next-auth.refresh-token', newTokenValue, {
      ...cookieBase,
      maxAge: getRefreshTokenMaxAge(stored.rememberMe),
    });

    return response;
  } catch (error) {
    logger.error('refresh', 'POST /api/auth/refresh failed', error);
    return apiServerError();
  }
}
