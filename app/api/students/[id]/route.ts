import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import User from '@/lib/models/User';
import Attendance from '@/lib/models/Attendance';
import School from '@/lib/models/School';
import { updateStudentSchema } from '@/lib/validation/student';
import { formatZodError } from '@/lib/validation';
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const student = await Student.findOne({ _id: id, schoolId }).lean();

    if (!student) return apiNotFound('Student not found');

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      const ids = (teacher?.assignedClassIds ?? []).map((id) => id.toString());
      if (!ids.includes(student.classId.toString())) {
        return apiForbidden('You do not have access to this student');
      }
    }

    const school = await School.findOne({ _id: schoolId })
      .select('academicYearConfig')
      .lean();

    const cls = student.classId
      ? await Class.findOne({ _id: student.classId, schoolId }).select('name').lean()
      : null;

    let attendanceSummary = { present: 0, absent: 0, late: 0, excused: 0, total: 0 };

    if (school?.academicYearConfig?.terms?.length) {
      const now = new Date();
      const currentTerm = school.academicYearConfig.terms.find(
        (t) => now >= new Date(t.startDate) && now <= new Date(t.endDate)
      ) || school.academicYearConfig.terms[0];

      const termStart = new Date(currentTerm.startDate);
      const termEnd = new Date(currentTerm.endDate);
      termEnd.setHours(23, 59, 59, 999);

      const stats = await Attendance.aggregate([
        {
          $match: {
            schoolId: student.schoolId,
            studentId: student._id,
            date: { $gte: termStart, $lte: termEnd },
          },
        },
        {
          $group: {
            _id: null,
            present: { $sum: { $cond: [{ $eq: ['$status', 'PRESENT'] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'ABSENT'] }, 1, 0] } },
            late: { $sum: { $cond: [{ $eq: ['$status', 'LATE'] }, 1, 0] } },
            excused: { $sum: { $cond: [{ $eq: ['$status', 'EXCUSED'] }, 1, 0] } },
            total: { $sum: 1 },
          },
        },
      ]);

      if (stats.length > 0) {
        attendanceSummary = {
          present: stats[0].present || 0,
          absent: stats[0].absent || 0,
          late: stats[0].late || 0,
          excused: stats[0].excused || 0,
          total: stats[0].total || 0,
        };
      }
    }

    const termName = school?.academicYearConfig?.terms?.length
      ? (school.academicYearConfig.terms.find(
          (t) => {
            const now = new Date();
            return now >= new Date(t.startDate) && now <= new Date(t.endDate);
          }
        )?.name || school.academicYearConfig.terms[0].name)
      : 'Current term';

    return apiSuccess({ student, className: (cls as { name?: string } | null)?.name ?? 'N/A', attendanceSummary, term: termName });
  } catch (error) {
    logger.error('students', 'GET /api/students/[id] failed', error);
    return apiServerError();
  }
}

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
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can update students');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateStudentSchema.safeParse(body);
    if (!parsed.success) {
      return apiBadRequest(`Could not update student: ${formatZodError(parsed.error)}`);
    }

    const updates: Record<string, unknown> = {};
    const allowedFields: Array<keyof typeof parsed.data> = [
      'firstName',
      'lastName',
      'dateOfBirth',
      'gender',
      'level',
      'classId',
      'enrollmentDate',
      'guardians',
      'status',
    ];

    for (const key of allowedFields) {
      if (parsed.data[key] !== undefined) {
        updates[key] = parsed.data[key];
      }
    }

    const dateFields = ['dateOfBirth', 'enrollmentDate'] as const;
    for (const field of dateFields) {
      if (typeof updates[field] === 'string') {
        updates[field] = new Date(updates[field] as string);
      }
    }

    if (Object.keys(updates).length === 0) {
      return apiBadRequest('No valid fields to update');
    }

    await connectDB();

    if (updates.classId) {
      const levelToCheck = (updates.level as string) ?? undefined;
      const currentStudent = levelToCheck ? null : await Student.findOne({ _id: id, schoolId }).select('level').lean();

      const newClass = await Class.findOne({ _id: updates.classId, schoolId }).select('level').lean();
      if (!newClass) {
        return apiBadRequest(
          'Class not found: it may have been deleted or belongs to another school. Select a class from the list and try again.'
        );
      }

      const effectiveLevel = levelToCheck || (currentStudent?.level as string);
      if (newClass.level !== effectiveLevel) {
        return apiBadRequest(
          `Student level "${effectiveLevel}" does not match class level "${newClass.level}". Change the level, or select a class in the ${effectiveLevel} stream.`
        );
      }
    }

    const student = await Student.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!student) return apiNotFound('Student not found');

    return apiSuccess({ student });
  } catch (error) {
    logger.error('students', 'PATCH /api/students/[id] failed', error);
    return apiServerError();
  }
}
