import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import bcrypt from 'bcryptjs';
import {
  apiSuccess,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';
import { revokeAllRefreshTokens } from '@/lib/auth/refreshToken';

const SALT_ROUNDS = 12;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can reset passwords');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const user = await User.findOne({ _id: id, schoolId })
      .select('_id firstName lastName email')
      .lean();

    if (!user) return apiNotFound('Staff member not found');

    const tempPassword = crypto.randomUUID().slice(0, 12);
    const passwordHash = await bcrypt.hash(tempPassword, SALT_ROUNDS);

    await User.updateOne(
      { _id: id, schoolId },
      { $set: { passwordHash } }
    );

    // A forced password reset must also terminate the target's existing sessions,
    // otherwise a refresh token captured beforehand keeps access alive.
    await revokeAllRefreshTokens(id, schoolId);

    return apiSuccess({
      message: 'Password reset successfully',
      temporaryPassword: tempPassword,
      staff: {
        _id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      },
    });
  } catch (error) {
    logger.error('staff', 'POST /api/staff/[id]/reset-password failed', error);
    return apiServerError();
  }
}
