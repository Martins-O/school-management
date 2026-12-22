import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Attendance from '@/lib/models/Attendance';
import User from '@/lib/models/User';
import { updateAttendanceSchema } from '@/lib/validation/attendance';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateAttendanceSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    await connectDB();

    const existing = await Attendance.findOne({ _id: id, schoolId }).select('classId').lean();
    if (!existing) return apiNotFound('Attendance record not found');

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({
        _id: session.user.id,
        schoolId,
        assignedClassIds: existing.classId,
      })
        .select('_id')
        .lean();

      if (!teacher) return apiForbidden('You can only correct attendance for your assigned classes');
    }

    const { status, note } = parsed.data;
    const update: Record<string, unknown> = { status };
    if (note !== undefined) {
      update.note = note;
    }

    const record = await Attendance.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: update },
      { new: true, runValidators: true }
    ).lean();

    if (!record) return apiNotFound('Attendance record not found');

    return apiSuccess({ attendance: record });
  } catch (error) {
    logger.error('attendance', 'PATCH /api/attendance/[id] failed', error);
    return apiServerError();
  }
}
