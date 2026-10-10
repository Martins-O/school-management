import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import TermRemark from '@/lib/models/TermRemark';
import User from '@/lib/models/User';
import Student from '@/lib/models/Student';
import { apiSuccess, apiUnauthorized, apiForbidden, apiNotFound, apiServerError } from '@/lib/api/response';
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

    // This route had no teacher check at all, so any teacher could read the
    // end-of-term remarks (conduct commentary) for any student in the school.
    // The sibling collection route enforces this via assignedClassIds; do the
    // same here by resolving the student's class first.
    if (session.user.role === 'TEACHER') {
      const student = await Student.findOne({ _id: studentId, schoolId })
        .select('classId')
        .lean();

      if (!student) {
        return apiNotFound('Student not found');
      }

      const classId = student.classId ? String(student.classId) : '';

      const teacher = classId
        ? await User.findOne({
            _id: session.user.id,
            schoolId,
            assignedClassIds: classId,
          })
            .select('_id')
            .lean()
        : null;

      if (!teacher) return apiForbidden('You are not assigned to this student');
    }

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
