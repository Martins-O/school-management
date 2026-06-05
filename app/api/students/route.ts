import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import { createStudentSchema, studentQuerySchema } from '@/lib/validation/student';
import {
  apiSuccess,
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = session.user.schoolId;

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
      return apiBadRequest('Invalid query parameters');
    }

    const { page, limit, search, classId, level, status } = parsed.data;

    await connectDB();

    const filter: Record<string, unknown> = { schoolId };

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      if (!teacher || !teacher.assignedClassIds?.length) {
        return apiSuccess({ students: [], pagination: { page, limit, total: 0, totalPages: 0 } });
      }

      filter.classId = { $in: teacher.assignedClassIds };
    }

    if (classId) {
      if (session.user.role === 'TEACHER') {
        const teacher = await User.findOne({ _id: session.user.id, schoolId })
          .select('assignedClassIds')
          .lean();

        const ids = (teacher?.assignedClassIds ?? []).map((id) => id.toString());
        if (!ids.includes(classId)) {
          return apiForbidden('You do not have access to this class');
        }
      }
      filter.classId = classId;
    }

    if (level) {
      filter.level = level;
    }

    if (status) {
      filter.status = status;
    } else if (session.user.role === 'TEACHER') {
      filter.status = 'ACTIVE';
    }

    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [students, total] = await Promise.all([
      Student.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Student.countDocuments(filter),
    ]);

    return apiSuccess({
      students,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error('students', 'GET /api/students failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can enrol students');

    const schoolId = session.user.schoolId;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = createStudentSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    const { firstName, lastName, dateOfBirth, gender, level, classId, enrollmentDate, guardians } =
      parsed.data;

    await connectDB();

    const student = await Student.create({
      schoolId,
      firstName,
      lastName,
      dateOfBirth: new Date(dateOfBirth),
      gender,
      level,
      classId,
      enrollmentDate: new Date(enrollmentDate),
      guardians,
      status: 'ACTIVE',
    } as Record<string, unknown>);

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
        status: student.status,
        guardians: student.guardians,
        createdAt: student.createdAt,
      },
    });
  } catch (error) {
    logger.error('students', 'POST /api/students failed', error);
    return apiServerError();
  }
}
