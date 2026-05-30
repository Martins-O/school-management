import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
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

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = session.user.schoolId;

    await connectDB();

    const cls = await Class.findOne({ _id: params.id, schoolId }).lean();

    if (!cls) return apiNotFound('Class not found');

    if (session.user.role === 'TEACHER') {
      if (cls.teacherId?.toString() !== session.user.id) {
        return apiForbidden('You are not assigned to this class');
      }
    }

    const students = await Student.find({
      schoolId,
      classId: params.id,
      status: 'ACTIVE',
    })
      .sort({ firstName: 1, lastName: 1 })
      .lean();

    return apiSuccess({ students, class: cls });
  } catch (error) {
    console.error('GET /api/classes/[id]/students error:', error);
    return apiServerError();
  }
}
