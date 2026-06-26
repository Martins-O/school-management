import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Notification from '@/lib/models/Notification';
import {
  apiSuccess,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const count = await Notification.countDocuments({
      schoolId,
      recipientId: session.user.id,
      isRead: false,
    });

    return apiSuccess({ unreadCount: count });
  } catch (error) {
    logger.error('notifications', 'unread-count GET failed', error);
    return apiServerError();
  }
}
