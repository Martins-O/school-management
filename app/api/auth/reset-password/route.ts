import { NextRequest } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import PasswordResetToken from '@/lib/models/PasswordResetToken';
import { apiSuccess, apiBadRequest, apiServerError } from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rateLimit';
import { hashToken, revokeAllRefreshTokens } from '@/lib/auth/refreshToken';

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

const SALT_ROUNDS = 12;

export async function POST(request: NextRequest) {
  const rateLimited = await rateLimit(request, 5);
  if (rateLimited) return rateLimited;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    const { token: rawToken, password } = parsed.data;

    await connectDB();

    // Single indexed lookup. This previously loaded every unexpired token across
    // all tenants and ran a bcrypt comparison against each — an unauthenticated
    // O(N) CPU-exhaustion vector that also broke tenant scoping (AGENTS.md §3.2).
    // tenant-scope-ignore: token hash is globally unique; schoolId is read from the stored token
    const matchedToken = await PasswordResetToken.findOne({
      token: hashToken(rawToken),
      expiresAt: { $gt: new Date() },
    }).lean();

    if (!matchedToken) {
      return apiBadRequest('Invalid or expired reset token');
    }

    const email = matchedToken.email as string;
    const schoolId = String(matchedToken.schoolId);

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const updatedUser = await User.findOneAndUpdate(
      { email, schoolId, isActive: true },
      { $set: { passwordHash } },
      { new: true }
    )
      .select('_id')
      .lean();

    // A reset is a credential change — terminate every existing session so a
    // refresh token captured beforehand cannot outlive the new password.
    if (updatedUser) {
      await revokeAllRefreshTokens(updatedUser._id.toString(), schoolId);
    }

    // Single-use: delete by the hashed token, scoped to the same tenant.
    await PasswordResetToken.deleteOne({ token: hashToken(rawToken), schoolId });

    return apiSuccess({ message: 'Password has been reset successfully.' });
  } catch (error) {
    logger.error('reset-password', 'POST /api/auth/reset-password failed', error);
    return apiServerError();
  }
}
