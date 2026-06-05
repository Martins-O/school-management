import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Class from '@/lib/models/Class';
import { createClassSchema, classQuerySchema } from '@/lib/validation/class';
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
    const parsed = classQuerySchema.safeParse({
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      level: searchParams.get('level') || undefined,
      academicYear: searchParams.get('academicYear') || undefined,
    });

    if (!parsed.success) {
      return apiBadRequest('Invalid query parameters');
    }

    const { page, limit, level, academicYear } = parsed.data;

    await connectDB();

    const filter: Record<string, unknown> = { schoolId };

    if (session.user.role === 'TEACHER') {
      filter.teacherId = session.user.id;
    }

    if (level) {
      filter.level = level;
    }

    if (academicYear) {
      filter.academicYear = academicYear;
    }

    const skip = (page - 1) * limit;

    const [classes, total] = await Promise.all([
      Class.find(filter)
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Class.countDocuments(filter),
    ]);

    return apiSuccess({
      classes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error('classes', 'GET /api/classes failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can create classes');

    const schoolId = session.user.schoolId;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = createClassSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    const { name, level, academicYear, teacherId } = parsed.data;

    await connectDB();

    const existing = await Class.findOne({ schoolId, name, academicYear })
      .select('_id')
      .lean();

    if (existing) {
      return apiBadRequest('A class with this name already exists for this academic year');
    }

    const classData: Record<string, unknown> = {
      schoolId,
      name,
      level,
      academicYear,
      studentIds: [],
    };
    if (teacherId) {
      classData.teacherId = teacherId;
    }

    const cls = await Class.create(classData);

    return apiCreated({
      class: {
        _id: cls._id.toString(),
        name: cls.name,
        level: cls.level,
        academicYear: cls.academicYear,
        teacherId: cls.teacherId ? cls.teacherId.toString() : null,
        studentIds: [],
      },
    });
  } catch (error) {
    logger.error('classes', 'POST /api/classes failed', error);
    return apiServerError();
  }
}
