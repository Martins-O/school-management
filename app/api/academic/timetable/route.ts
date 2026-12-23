import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Timetable from '@/lib/models/Timetable';
import User from '@/lib/models/User';
// Imported and referenced so populate() has the referenced schemas registered
// in this module's graph; otherwise Mongoose throws MissingSchemaError.
import Class from '@/lib/models/Class';
import Subject from '@/lib/models/Subject';

function referencedModels() {
  return [Class, Subject];
}
import { createTimetableSchema, timetableQuerySchema } from '@/lib/validation/timetable';
import {
  apiSuccess,
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { timetableFilter } from '@/lib/api/filters';
import { rateLimit } from '@/lib/api/rateLimit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = timetableQuerySchema.safeParse({
      classId: searchParams.get('classId') || undefined,
      teacherId: searchParams.get('teacherId') || undefined,
      dayOfWeek: searchParams.get('dayOfWeek') || undefined,
    });

    if (!parsed.success) return apiBadRequest('Invalid query parameters');

    const { classId, teacherId, dayOfWeek } = parsed.data;

    await connectDB();
    referencedModels();

    const filter = timetableFilter(schoolId, {
      classId,
      teacherId: session.user.role === 'ADMIN' ? teacherId : undefined,
      dayOfWeek: dayOfWeek !== undefined ? String(dayOfWeek) : undefined,
      teacherSelfId: session.user.role === 'TEACHER' ? session.user.id : undefined,
    });

    const entries = await Timetable.find(filter)
      .populate('subjectId', 'name code')
      .populate('teacherId', 'firstName lastName')
      .populate('classId', 'name level')
      .sort({ dayOfWeek: 1, startTime: 1 })
      .lean();

    return apiSuccess({ entries });
  } catch (error) {
    logger.error('academic/timetable', 'GET /api/academic/timetable failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can manage timetable');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = createTimetableSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    await connectDB();

    const data = parsed.data;

    if (!data.teacherId) {
      return apiBadRequest('teacherId is required');
    }

    const [cls, subject, teacher] = await Promise.all([
      Class.findOne({ _id: data.classId, schoolId }).select('_id').lean(),
      Subject.findOne({ _id: data.subjectId, schoolId }).select('_id').lean(),
      User.findOne({ _id: data.teacherId, schoolId, role: 'TEACHER', isActive: true }).select('_id').lean(),
    ]);
    if (!cls) return apiBadRequest('Class not found');
    if (!subject) return apiBadRequest('Subject not found');
    if (!teacher) return apiBadRequest('Teacher not found or not active');

    const conflict = await Timetable.findOne({
      schoolId,
      dayOfWeek: data.dayOfWeek,
      term: data.term,
      academicYear: data.academicYear,
      $or: [
        { classId: data.classId },
        { teacherId: data.teacherId },
      ],
      startTime: { $lt: data.endTime },
      endTime: { $gt: data.startTime },
    }).lean();
    if (conflict) return apiBadRequest('Timetable clash: class or teacher already booked at this time');

    const entry = await Timetable.create({
      schoolId,
      classId: data.classId,
      subjectId: data.subjectId,
      teacherId: data.teacherId,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
      term: data.term,
      academicYear: data.academicYear,
    });

    return apiCreated({ entry });
  } catch (error) {
    logger.error('academic/timetable', 'POST /api/academic/timetable failed', error);
    return apiServerError();
  }
}
