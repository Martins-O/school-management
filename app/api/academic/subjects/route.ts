import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Subject from '@/lib/models/Subject';
import { createSubjectSchema, subjectQuerySchema } from '@/lib/validation/subject';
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
import { subjectFilter } from '@/lib/api/filters';
import { rateLimit } from '@/lib/api/rateLimit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = subjectQuerySchema.safeParse({
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      level: searchParams.get('level') || undefined,
    });

    if (!parsed.success) return apiBadRequest(`Invalid query parameters: ${formatZodError(parsed.error)}`);

    const { page, limit, level } = parsed.data;

    await connectDB();

    const filter = subjectFilter(schoolId, { level });

    const skip = (page - 1) * limit;

    const [subjects, total] = await Promise.all([
      Subject.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
      Subject.countDocuments(filter),
    ]);

    return apiSuccess({
      subjects,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error('academic/subjects', 'GET /api/academic/subjects failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can manage subjects');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = createSubjectSchema.safeParse({
      ...(typeof body === 'object' && body !== null ? body : {}),
      ...(typeof body === 'object' && body !== null && typeof (body as { code?: unknown }).code === 'string'
        ? { code: ((body as { code: string }).code).trim().toUpperCase() }
        : {}),
    });
    if (!parsed.success) {
      return apiBadRequest(`Could not create subject: ${formatZodError(parsed.error)}`);
    }

    await connectDB();

    const existing = await Subject.findOne({ schoolId, code: parsed.data.code })
      .select('name')
      .lean();
    if (existing) {
      return apiBadRequest(
        `Catalog code "${parsed.data.code}" is already used by "${(existing as { name?: string }).name ?? 'another subject'}". Pick a different code, or edit the existing subject.`
      );
    }

    const subject = await Subject.create({ schoolId, ...parsed.data });

    return apiCreated({ subject });
  } catch (error) {
    logger.error('academic/subjects', 'POST /api/academic/subjects failed', error);
    return apiServerError();
  }
}
