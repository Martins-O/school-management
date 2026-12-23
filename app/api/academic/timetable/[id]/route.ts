import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Timetable from '@/lib/models/Timetable';
import Class from '@/lib/models/Class';
import Subject from '@/lib/models/Subject';
import User from '@/lib/models/User';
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

    const data = parsed.data;

    if (data.classId) {
      const cls = await Class.findOne({ _id: data.classId, schoolId }).select('_id').lean();
      if (!cls) return apiBadRequest('Class not found');
    }
    if (data.subjectId) {
      const subject = await Subject.findOne({ _id: data.subjectId, schoolId }).select('_id').lean();
      if (!subject) return apiBadRequest('Subject not found');
    }
    if (data.teacherId) {
      const teacher = await User.findOne({ _id: data.teacherId, schoolId, role: 'TEACHER', isActive: true }).select('_id').lean();
      if (!teacher) return apiBadRequest('Teacher not found or not active');
    }

    const existing = await Timetable.findOne({ _id: id, schoolId }).lean();
    if (!existing) return apiNotFound('Timetable entry not found');

    const merged = {
      classId: data.classId ?? existing.classId,
      teacherId: data.teacherId ?? existing.teacherId,
      dayOfWeek: data.dayOfWeek ?? existing.dayOfWeek,
      startTime: data.startTime ?? existing.startTime,
      endTime: data.endTime ?? existing.endTime,
      term: data.term ?? existing.term,
      academicYear: data.academicYear ?? existing.academicYear,
    };

    const conflict = await Timetable.findOne({
      _id: { $ne: id },
      schoolId,
      dayOfWeek: merged.dayOfWeek,
      term: merged.term,
      academicYear: merged.academicYear,
      $or: [
        { classId: merged.classId },
        { teacherId: merged.teacherId },
      ],
      startTime: { $lt: merged.endTime },
      endTime: { $gt: merged.startTime },
    }).lean();
    if (conflict) return apiBadRequest('Timetable clash: class or teacher already booked at this time');

    const entry = await Timetable.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: data },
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
