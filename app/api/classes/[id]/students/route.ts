import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Class from '@/lib/models/Class';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import {
  apiSuccess,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
  apiBadRequest,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { idParamSchema } from '@/lib/api/validation';

/** A single class roster is bounded in practice; cap it so it cannot exhaust memory. */
const MAX_ROSTER_SIZE = 500;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Validate the path param before it reaches the database. An unvalidated
    // id raises a Mongoose CastError, which surfaces as a 500 instead of a 400.
    const parsedId = idParamSchema.safeParse({ id });
    if (!parsedId.success) return apiBadRequest('Invalid class id');

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const cls = await Class.findOne({ _id: id, schoolId }).lean();

    if (!cls) return apiNotFound('Class not found');

    // Authorise on `User.assignedClassIds`, which is the definition every other
    // teacher-scoped route uses. This route previously checked `Class.teacherId`
    // (form teacher), so revoking access via assignedClassIds did not revoke it
    // here, and the two definitions could disagree.
    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      const assigned = ((teacher as { assignedClassIds?: unknown[] } | null)?.assignedClassIds ?? []).map(
        (cid) => String(cid)
      );

      if (!assigned.includes(id)) {
        return apiForbidden('You are not assigned to this class');
      }
    }

    const students = await Student.find({
      schoolId,
      classId: id,
      status: 'ACTIVE',
    })
      .sort({ firstName: 1, lastName: 1 })
      .limit(MAX_ROSTER_SIZE)
      .lean();

    return apiSuccess({ students, class: cls });
  } catch (error) {
    logger.error('classes', 'GET /api/classes/[id]/students failed', error);
    return apiServerError();
  }
}
