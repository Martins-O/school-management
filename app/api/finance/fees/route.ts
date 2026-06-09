import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import Student from '@/lib/models/Student';
import FeeStructure from '@/lib/models/FeeStructure';
import { feeQuerySchema } from '@/lib/validation/fee';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { feeFilter } from '@/lib/api/filters';

export async function GET(request: NextRequest) {
  let schoolId: string | null = null;
  let studentId: string | undefined;

  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = feeQuerySchema.safeParse({
      studentId: searchParams.get('studentId') || undefined,
      status: searchParams.get('status') || undefined,
      term: searchParams.get('term') || undefined,
      academicYear: searchParams.get('academicYear') || undefined,
      classId: searchParams.get('classId') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    if (!parsed.success) return apiBadRequest('Invalid query parameters');

    const { studentId: sid, status, term, academicYear, classId, page, limit } = parsed.data;
    studentId = sid;

    await connectDB();

    const filter = feeFilter(schoolId, { studentId: sid, status, term, academicYear, classId });

    const skip = (page - 1) * limit;

    const [fees, total] = await Promise.all([
      Fee.find(filter)
        .populate('studentId', 'firstName lastName level')
        .populate('feeStructureId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Fee.countDocuments(filter),
    ]);

    return apiSuccess({
      fees,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    const stack = error instanceof Error ? error.stack : '';
    logger.error('finance/fees', 'GET /api/finance/fees failed', error, { studentId, schoolId });
    return NextResponse.json({ success: false, error: message, stack: stack?.split('\n').slice(0, 4).join('\n') }, { status: 500 });
  }
}
