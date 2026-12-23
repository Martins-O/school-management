import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Class from '@/lib/models/Class';
import { createClassSchema, classQuerySchema } from '@/lib/validation/class';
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
import { classFilter } from '@/lib/api/filters';
import { rateLimit } from '@/lib/api/rateLimit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = classQuerySchema.safeParse({
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      level: searchParams.get('level') || undefined,
      academicYear: searchParams.get('academicYear') || undefined,
    });

    if (!parsed.success) {
      return apiBadRequest(`Invalid query parameters: ${formatZodError(parsed.error)}`);
    }

    const { page, limit, level, academicYear } = parsed.data;

    await connectDB();

    const filter = classFilter(schoolId, {
      level,
      academicYear,
      teacherId: session.user.role === 'TEACHER' ? session.user.id : undefined,
    });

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
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can create classes');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = createClassSchema.safeParse(body);
    if (!parsed.success) {
      return apiBadRequest(`Could not create class: ${formatZodError(parsed.error)}`);
    }

    const { name, level, academicYear, teacherId } = parsed.data;

    await connectDB();

    const existing = await Class.findOne({ schoolId, name, academicYear })
      .select('_id')
      .lean();

    if (existing) {
      return apiBadRequest(
        `A class with this name already exists for the ${academicYear} academic year. Change the class name, or select a different academic year.`
      );
    }

    const cls = await Class.create({
      schoolId,
      name,
      level,
      academicYear,
      studentIds: [],
      ...(teacherId ? { teacherId } : {}),
    });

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
