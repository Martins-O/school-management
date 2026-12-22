import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';
import { revokeAllRefreshTokens } from '@/lib/auth/refreshToken';

const updateProfileSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Invalid email address'),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const userId = session.user.id;

    await connectDB();

    // Query MUST include schoolId for tenant isolation
    const user = await User.findOne({ _id: userId, schoolId })
      .select('-passwordHash')
      .populate('assignedClassIds', 'name level')
      .populate('assignedSubjectIds', 'name code')
      .lean();

    if (!user) return apiBadRequest('User not found');

    return apiSuccess({ user });
  } catch (error) {
    logger.error('profile', 'GET /api/profile failed', error);
    return apiServerError();
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const userId = session.user.id;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    const { firstName, lastName, email, currentPassword, newPassword } = parsed.data;

    await connectDB();

    // Email check within same school
    const existingEmailUser = await User.findOne({
      _id: { $ne: userId },
      schoolId,
      email,
    }).lean();

    if (existingEmailUser) {
      return apiBadRequest('A user with this email already exists in your school');
    }

// Retrieve full user document, explicitly including the password hash for verification
const user = await User.findOne({ _id: userId, schoolId }).select('+passwordHash');
    if (!user) return apiBadRequest('User not found');

    // Update basic fields
    user.firstName = firstName;
    user.lastName = lastName;
    user.email = email;

    // Handle password change if requested
    if (currentPassword || newPassword) {
      if (!currentPassword || !newPassword) {
        return apiBadRequest('Both current and new password are required to change your password');
      }

      const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValidPassword) {
        return apiBadRequest('Incorrect current password');
      }

      user.passwordHash = newPassword;
      await user.save();

      // Changing the password must invalidate every outstanding refresh token,
      // otherwise a token stolen beforehand remains valid for up to 30 days.
      await revokeAllRefreshTokens(userId, schoolId);

      // `toJSON()` applies the schema transform, which strips passwordHash.
      return apiSuccess({ user: user.toJSON() });
    }

    await user.save();

    return apiSuccess({ user: user.toJSON() });
  } catch (error) {
    logger.error('profile', 'PATCH /api/profile failed', error);
    return apiServerError();
  }
}
