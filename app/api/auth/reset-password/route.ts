import { NextRequest } from 'next/server';
import { z } from 'zod';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import PasswordResetToken from '@/lib/models/PasswordResetToken';
import { apiSuccess, apiBadRequest, apiServerError } from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rateLimit';

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

const SALT_ROUNDS = 12;

export async function POST(request: NextRequest) {
  const rateLimited = rateLimit(request, 5);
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

    const allTokens = await PasswordResetToken.find({
      expiresAt: { $gt: new Date() },
    }).lean();

    let matchedToken: Record<string, unknown> | null = null;
    for (const t of allTokens) {
      const valid = await bcrypt.compare(rawToken, t.token);
      if (valid) {
        matchedToken = t as unknown as Record<string, unknown>;
        break;
      }
    }

    if (!matchedToken) {
      return apiBadRequest('Invalid or expired reset token');
    }

    const email = matchedToken.email as string;
    const schoolId = matchedToken.schoolId as string;
    const tokenId = (matchedToken._id as mongoose.Types.ObjectId).toString();

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    await User.updateOne(
      { email, schoolId, isActive: true },
      { $set: { passwordHash } }
    );

    await PasswordResetToken.findByIdAndDelete(tokenId);

    return apiSuccess({ message: 'Password has been reset successfully.' });
  } catch (error) {
    logger.error('reset-password', 'POST /api/auth/reset-password failed', error);
    return apiServerError();
  }
}
