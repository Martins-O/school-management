import { NextRequest, NextResponse } from 'next/server';
import { encode } from 'next-auth/jwt';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import RefreshToken from '@/lib/models/RefreshToken';
import User from '@/lib/models/User';
import { generateRefreshToken, hashToken, getRefreshTokenExpiry, getRefreshTokenMaxAge, ACCESS_TOKEN_MAX_AGE_SECONDS } from '@/lib/auth/refreshToken';
import { apiUnauthorized, apiServerError } from '@/lib/api/response';
import { rateLimitDb } from '@/lib/api/rateLimit';

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimitDb(request, 5);
    if (rateLimited) return rateLimited;

    const refreshTokenValue =
      request.cookies.get('next-auth.refresh-token')?.value ??
      (await request.json().catch(() => ({}))).refreshToken;

    if (!refreshTokenValue) {
      return apiUnauthorized('Refresh token required');
    }

    await connectDB();

    const tokenHash = hashToken(refreshTokenValue);

    // tenant-scope-ignore: token hash is globally unique; schoolId is read from the stored token
    const stored = await RefreshToken.findOne({
      token: tokenHash,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!stored) {
      return apiUnauthorized('Invalid or expired session');
    }

    // Scope the user lookup to the token's tenant so a mismatched record can
    // never mint a session for another school.
    const user = await User.findOne({ _id: stored.userId, schoolId: stored.schoolId })
      .select('firstName lastName role isActive')
      .lean();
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
      token: hashToken(newTokenValue),
      expiresAt,
      rememberMe: stored.rememberMe,
      userAgent: request.headers.get('user-agent') ?? undefined,
      ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
    });

    stored.isRevoked = true;
    stored.revokedAt = new Date();
    (stored as unknown as Record<string, unknown>).replacedBy = newToken._id;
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
