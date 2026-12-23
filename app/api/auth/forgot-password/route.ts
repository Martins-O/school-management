import { NextRequest } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import User from '@/lib/models/User';
import PasswordResetToken from '@/lib/models/PasswordResetToken';
import { queueEmail } from '@/lib/email/sendEmail';
import { buildResetLinkHtml } from '@/lib/email/templates/resetLink';
import { apiSuccess, apiBadRequest, apiServerError } from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rateLimit';
import { hashToken } from '@/lib/auth/refreshToken';

const forgotPasswordSchema = z.object({
  email: z.string().email(),
  slug: z.string().min(1),
});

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

    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    const { email, slug } = parsed.data;

    await connectDB();

    const school = await School.findOne({ slug, isActive: true }).select('_id name').lean();
    if (!school) {
      return apiSuccess({ message: 'If an account exists, a reset link has been sent.' });
    }

    const schoolId = school._id as unknown as string;
    const schoolName = (school as unknown as Record<string, unknown>).name as string;

    const user = await User.findOne({ email, schoolId, isActive: true })
      .select('_id firstName lastName email')
      .lean();

    if (!user) {
      return apiSuccess({ message: 'If an account exists, a reset link has been sent.' });
    }

    const rawToken = crypto.randomUUID();
    // SHA-256 (not bcrypt): reset tokens are high-entropy random UUIDs, so there is
    // nothing to brute-force, and a deterministic digest keeps the lookup a single
    // indexed query instead of a full-table scan. See /api/auth/reset-password.
const hashedToken = hashToken(rawToken);

    const domain = process.env.NEXT_PUBLIC_APP_DOMAIN;
    if (!domain) {
      // Fail closed rather than silently emailing a link to localhost.
      logger.error('forgot-password', 'NEXT_PUBLIC_APP_DOMAIN is not configured');
      return apiServerError();
    }
    const resetUrl = `https://${slug}.${domain}/auth/reset-password?token=${rawToken}`;

    await PasswordResetToken.create({
      email,
      schoolId,
      token: hashedToken,
      expiresAt: new Date(Date.now() + 3600_000),
    });

    try {
      const systemAddress = process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com';
      await queueEmail({
        schoolId,
        to: [email],
        from: `"${schoolName}" <${systemAddress}>`,
        subject: `Reset your ${schoolName} password`,
        html: buildResetLinkHtml({
          schoolName,
          userName: `${(user as unknown as Record<string, unknown>).firstName as string} ${(user as unknown as Record<string, unknown>).lastName as string}`,
          resetUrl,
        }),
      });
    } catch (e) {
      logger.warn('forgot-password', 'Failed to queue reset email', e);
    }

    return apiSuccess({ message: 'If an account exists, a reset link has been sent.' });
  } catch (error) {
    logger.error('forgot-password', 'POST /api/auth/forgot-password failed', error);
    return apiServerError();
  }
}
