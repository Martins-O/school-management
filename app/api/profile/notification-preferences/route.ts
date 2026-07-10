import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { notificationPreferencesSchema } from '@/lib/validation/notificationPreferences';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const userId = session.user.id;

    await connectDB();

    const user = await User.findOne({ _id: userId, schoolId })
      .select('notificationPreferences')
      .lean();

    if (!user) return apiBadRequest('User not found');

    return apiSuccess({
      preferences: (user as unknown as Record<string, unknown>).notificationPreferences,
    });
  } catch (error) {
    logger.error('notification-preferences', 'GET failed', error);
    return apiServerError();
  }
}

export async function PATCH(request: NextRequest) {
  try {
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

    const parsed = notificationPreferencesSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    await connectDB();

    const update: Record<string, unknown> = {};
    if (parsed.data.defaults) {
      update['notificationPreferences.defaults'] = parsed.data.defaults;
    }
    if (parsed.data.overrides) {
      update['notificationPreferences.overrides'] = parsed.data.overrides;
    }

    if (Object.keys(update).length === 0) {
      return apiBadRequest('No valid preferences provided');
    }

    const user = await User.findOneAndUpdate(
      { _id: userId, schoolId },
      { $set: update },
      { new: true, select: 'notificationPreferences' }
    ).lean();

    if (!user) return apiBadRequest('User not found');

    return apiSuccess({
      preferences: (user as unknown as Record<string, unknown>).notificationPreferences,
    });
  } catch (error) {
    logger.error('notification-preferences', 'PATCH failed', error);
    return apiServerError();
  }
}
