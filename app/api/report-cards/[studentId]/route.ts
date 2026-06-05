import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import { reportCardQuerySchema } from '@/lib/validation/reportCard';
import { aggregateReportCard } from '@/lib/reportCard/aggregateData';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { studentId } = await params;

    const { searchParams } = request.nextUrl;
    const parsed = reportCardQuerySchema.safeParse({
      term: searchParams.get('term'),
      academicYear: searchParams.get('academicYear'),
    });

    if (!parsed.success) return apiBadRequest('Term and academicYear are required');

    const { term, academicYear } = parsed.data;

    await connectDB();

    const student = await Student.findOne({ _id: studentId, schoolId })
      .select('firstName lastName classId')
      .lean();
    if (!student) return apiNotFound('Student not found');

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      const allowed = (teacher?.assignedClassIds ?? []).map((id) => id.toString());
      if (!allowed.includes(student.classId.toString())) {
        return apiForbidden('You can only view report cards for your assigned classes');
      }
    }

    const data = await aggregateReportCard(schoolId, studentId, term, academicYear);

    return apiSuccess({ reportCard: data });
  } catch (error) {
    logger.error('report-cards', 'GET /api/report-cards/[studentId] failed', error);
    return apiServerError();
  }
}
