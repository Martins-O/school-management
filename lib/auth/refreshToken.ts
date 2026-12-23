import crypto from 'crypto';
import mongoose from 'mongoose';
import RefreshToken from '@/lib/models/RefreshToken';

export const ACCESS_TOKEN_MAX_AGE_SECONDS = 900;
export const REFRESH_TOKEN_REMEMBER_ME_DAYS = 30;
export const REFRESH_TOKEN_DEFAULT_HOURS = 24;

export function generateRefreshToken(): string {
  return crypto.randomUUID();
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getRefreshTokenExpiry(rememberMe: boolean): Date {
  const date = new Date();
  if (rememberMe) {
    date.setDate(date.getDate() + REFRESH_TOKEN_REMEMBER_ME_DAYS);
  } else {
    date.setHours(date.getHours() + REFRESH_TOKEN_DEFAULT_HOURS);
  }
  return date;
}

export function getRefreshTokenMaxAge(rememberMe: boolean): number {
  if (rememberMe) {
    return REFRESH_TOKEN_REMEMBER_ME_DAYS * 86400;
  }
  return REFRESH_TOKEN_DEFAULT_HOURS * 3600;
}

/**
 * Revoke every outstanding refresh token for a user.
 *
 * Call this whenever a credential changes (password set/reset, forced logout).
 * Without it, a refresh token stolen before the change stays valid for up to
 * 30 days — precisely the window in which a user believes they have locked
 * an attacker out.
 *
 * Scoped by `schoolId` as well as `userId` so it can never cross a tenant
 * boundary (AGENTS.md §3.2).
 */
export async function revokeAllRefreshTokens(userId: string, schoolId: string): Promise<number> {
  const result = await RefreshToken.updateMany(
    {
      userId: new mongoose.Types.ObjectId(userId),
      schoolId: new mongoose.Types.ObjectId(schoolId),
      isRevoked: false,
    } as Record<string, unknown>,
    { $set: { isRevoked: true, revokedAt: new Date() } }
  );

  return result.modifiedCount ?? 0;
}
