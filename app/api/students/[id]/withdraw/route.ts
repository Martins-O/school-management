import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import {
  apiSuccess,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = rateLimit(request);
    if (rateLimited) return rateLimited;
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can withdraw students');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const student = await Student.findOneAndUpdate(
      { _id: id, schoolId, status: 'ACTIVE' },
      { $set: { status: 'WITHDRAWN' } },
      { new: true }
    ).lean();

    if (!student) return apiNotFound('Active student not found');

    return apiSuccess({ student });
  } catch (error) {
    logger.error('students', 'POST /api/students/[id]/withdraw failed', error);
    return apiServerError();
  }
}
