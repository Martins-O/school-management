import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Timetable from '@/lib/models/Timetable';
import { updateTimetableSchema } from '@/lib/validation/timetable';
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
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateTimetableSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    await connectDB();

    const entry = await Timetable.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).lean();

    if (!entry) return apiNotFound('Timetable entry not found');

    return apiSuccess({ entry });
  } catch (error) {
    logger.error('academic/timetable', 'PATCH /api/academic/timetable/[id] failed', error);
    return apiServerError();
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { id } = await params;

    await connectDB();

    const entry = await Timetable.findOneAndDelete({ _id: id, schoolId }).lean();

    if (!entry) return apiNotFound('Timetable entry not found');

    return apiSuccess({ deleted: true });
  } catch (error) {
    logger.error('academic/timetable', 'DELETE /api/academic/timetable/[id] failed', error);
    return apiServerError();
  }
}
