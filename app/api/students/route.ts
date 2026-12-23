import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import User from '@/lib/models/User';
import School from '@/lib/models/School';
import Counter from '@/lib/models/Counter';
import { createStudentSchema, studentQuerySchema } from '@/lib/validation/student';
import { formatZodError } from '@/lib/validation';
import {
  apiSuccess,
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { studentFilter } from '@/lib/api/filters';
import { rateLimit } from '@/lib/api/rateLimit';
import { withIdempotency } from '@/lib/middleware/withIdempotency';
import { notify } from '@/lib/notification';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = studentQuerySchema.safeParse({
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      search: searchParams.get('search') || undefined,
      classId: searchParams.get('classId') || undefined,
      level: searchParams.get('level') || undefined,
      status: searchParams.get('status') || undefined,
    });

    if (!parsed.success) {
      return apiBadRequest(`Invalid query parameters: ${formatZodError(parsed.error)}`);
    }

    const { page, limit, search, classId, level, status } = parsed.data;

    await connectDB();

    let teacherAssignedClassIds: string[] | undefined;

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      if (!teacher || !teacher.assignedClassIds?.length) {
        return apiSuccess({ students: [], pagination: { page, limit, total: 0, totalPages: 0 } });
      }

      teacherAssignedClassIds = teacher.assignedClassIds.map((id: { toString(): string }) => id.toString());

      if (classId && !teacherAssignedClassIds.includes(classId)) {
        return apiForbidden('You do not have access to this class');
      }
    }

    const filter = studentFilter(schoolId, {
      classId,
      level,
      status,
      search,
      teacherAssignedClassIds,
    });

    const skip = (page - 1) * limit;

    const [students, total, activeCount, primaryCount, secondaryCount, schoolTotal] = await Promise.all([
      Student.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Student.countDocuments(filter),
      Student.countDocuments({ schoolId, status: 'ACTIVE' }),
      Student.countDocuments({ schoolId, level: 'PRIMARY' }),
      Student.countDocuments({ schoolId, level: 'SECONDARY' }),
      Student.countDocuments({ schoolId }),
    ]);

    return apiSuccess({
      students,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      counts: {
        active: activeCount,
        primary: primaryCount,
        secondary: secondaryCount,
        total: schoolTotal,
      },
    });
  } catch (error) {
    logger.error('students', 'GET /api/students failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  return withIdempotency(request, async (session) => {
    try {
      const rateLimited = await rateLimit(request);
      if (rateLimited) return rateLimited;
      if (!session) return apiUnauthorized('Authentication required');
      if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can enrol students');

      const schoolId = getSchoolId(request, session.user.schoolId);
      if (!schoolId) return apiForbidden('Tenant mismatch');

      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return apiBadRequest('Invalid JSON body');
      }

      const parsed = createStudentSchema.safeParse(body);
      if (!parsed.success) {
        return apiBadRequest(`Could not enrol student: ${formatZodError(parsed.error)}`);
      }

      const { firstName, lastName, dateOfBirth, gender, level, classId, enrollmentDate, guardians } =
        parsed.data;

      await connectDB();

      const cls = await Class.findOne({ _id: classId, schoolId }).select('name level').lean();
      if (!cls) {
        return apiBadRequest(
          'Class not found: it may have been deleted or belongs to another school. Select a class from the list and try again.'
        );
      }
      if (cls.level !== level) {
        return apiBadRequest(
          `Student level "${level}" does not match class level "${cls.level}". Change the level, or select a class in the ${level} stream.`
        );
      }
      const className = (cls as unknown as Record<string, unknown>).name as string;

      const school = await School.findOne({ _id: schoolId }).select('studentIdPrefix').lean();
      const prefix = (school as unknown as Record<string, unknown>)?.studentIdPrefix as string || 'STU';
      const year = new Date(enrollmentDate).getFullYear();
      const counterPrefix = `${prefix}-${year}`;

      const counter = await Counter.findOneAndUpdate(
        { schoolId, prefix: counterPrefix },
        { $inc: { seq: 1 } },
        { upsert: true, new: true },
      );

      const studentNumber = `${counterPrefix}-${String(counter.seq).padStart(4, '0')}`;

      const student = await Student.create({
        schoolId,
        firstName,
        lastName,
        dateOfBirth: new Date(dateOfBirth),
        gender,
        level,
        classId,
        enrollmentDate: new Date(enrollmentDate),
        studentNumber,
        guardians,
        status: 'ACTIVE',
      } as Record<string, unknown>);

      try {
        await notify({
          schoolId,
          type: 'STUDENT_ENROLLED',
          title: 'Student Enrolled',
          message: `${firstName} ${lastName} has been enrolled in ${className}.`,
          data: { studentId: student._id.toString(), classId },
          recipients: [
            { userId: session.user.id, preferences: { inApp: true, email: false, sms: false } },
          ],
        });
      } catch (e) {
        logger.warn('students', 'Failed to send enrolment notification', e);
      }

      return apiCreated({
        student: {
          _id: student._id.toString(),
          firstName: student.firstName,
          lastName: student.lastName,
          dateOfBirth: student.dateOfBirth,
          gender: student.gender,
          level: student.level,
          classId: student.classId.toString(),
          enrollmentDate: student.enrollmentDate,
          studentNumber: student.studentNumber,
          status: student.status,
          guardians: student.guardians,
          createdAt: student.createdAt,
        },
      });
    } catch (error) {
      logger.error('students', 'POST /api/students failed', error);
      return apiServerError('Could not enrol the student because of a server error. Check that all fields are correct, then try again.');
    }
  });
}
