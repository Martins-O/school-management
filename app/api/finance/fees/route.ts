import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import mongoose from 'mongoose';
import { feeQuerySchema } from '@/lib/validation/fee';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = session.user.schoolId;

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

    const { studentId, status, term, academicYear, classId, page, limit } = parsed.data;

    await connectDB();

    const filter: Record<string, unknown> = { schoolId };

    if (studentId) filter.studentId = new mongoose.Types.ObjectId(studentId);
    if (status) filter.status = status;
    if (term) filter.term = term;
    if (academicYear) filter.academicYear = academicYear;
    if (classId) filter.classId = new mongoose.Types.ObjectId(classId);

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
    logger.error('finance/fees', 'GET /api/finance/fees failed', error);
    return apiServerError();
  }
}
