import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Class from '@/lib/models/Class';
import Student from '@/lib/models/Student';
import {
  apiSuccess,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const cls = await Class.findOne({ _id: id, schoolId }).lean();

    if (!cls) return apiNotFound('Class not found');

    if (session.user.role === 'TEACHER') {
      if (cls.teacherId?.toString() !== session.user.id) {
        return apiForbidden('You are not assigned to this class');
      }
    }

    const students = await Student.find({
      schoolId,
      classId: id,
      status: 'ACTIVE',
    })
      .sort({ firstName: 1, lastName: 1 })
      .lean();

    return apiSuccess({ students, class: cls });
  } catch (error) {
    logger.error('classes', 'GET /api/classes/[id]/students failed', error);
    return apiServerError();
  }
}
