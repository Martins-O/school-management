import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import TermRemark from '@/lib/models/TermRemark';
import { apiSuccess, apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { studentId } = await params;
    const { searchParams } = request.nextUrl;
    const term = searchParams.get('term');
    const academicYear = searchParams.get('academicYear');

    if (!term || !academicYear) {
      return apiSuccess({ remark: null });
    }

    await connectDB();

    const remark = await TermRemark.findOne({
      schoolId,
      studentId,
      term,
      academicYear,
    })
      .select('remarks createdBy createdAt updatedAt')
      .lean();

    return apiSuccess({ remark });
  } catch (error) {
    logger.error('term-remarks', 'GET /api/term-remarks/[studentId] failed', error);
    return apiServerError();
  }
}
