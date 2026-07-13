import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import FeeStructure from '@/lib/models/FeeStructure';
import School from '@/lib/models/School';
import { createFeeStructureSchema, feeStructureQuerySchema } from '@/lib/validation/feeStructure';
import {
  apiSuccess,
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { feeStructureFilter } from '@/lib/api/filters';
import { rateLimit } from '@/lib/api/rateLimit';
import { withIdempotency } from '@/lib/middleware/withIdempotency';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = feeStructureQuerySchema.safeParse({
      term: searchParams.get('term') || undefined,
      academicYear: searchParams.get('academicYear') || undefined,
      applicableTo: searchParams.get('applicableTo') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    if (!parsed.success) return apiBadRequest('Invalid query parameters');

    const { term, academicYear, applicableTo, page, limit } = parsed.data;

    await connectDB();

    const filter = feeStructureFilter(schoolId, { term, academicYear, applicableTo });

    const skip = (page - 1) * limit;

    const [structures, total] = await Promise.all([
      FeeStructure.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
      FeeStructure.countDocuments(filter),
    ]);

    return apiSuccess({
      structures,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error('finance/fee-structures', 'GET /api/finance/fee-structures failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  return withIdempotency(request, async () => {
    try {
      const rateLimited = rateLimit(request);
      if (rateLimited) return rateLimited;
      const session = await getServerSession(authOptions);
      if (!session) return apiUnauthorized();
      if (session.user.role !== 'ADMIN') return apiForbidden();

      const schoolId = getSchoolId(request, session.user.schoolId);
      if (!schoolId) return apiForbidden('Tenant mismatch');

      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return apiBadRequest('Invalid JSON body');
      }

      const parsed = createFeeStructureSchema.safeParse(body);
      if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

      await connectDB();

      const school = await School.findById(schoolId).select('currency').lean();
      if (!school) return apiBadRequest('School not found');

      const data = parsed.data;

      const structure = await FeeStructure.create({
        schoolId,
        name: data.name,
        amount: data.amount,
        currency: school.currency,
        applicableTo: data.applicableTo,
        classId: data.classId ?? undefined,
        term: data.term,
        academicYear: data.academicYear,
      });

      return apiCreated({ structure });
    } catch (error) {
      logger.error('finance/fee-structures', 'POST /api/finance/fee-structures failed', error);
      return apiServerError();
    }
  });
}
