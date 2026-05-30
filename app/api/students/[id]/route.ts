import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import { updateStudentSchema } from '@/lib/validation/student';
import {
  apiSuccess,
  apiBadRequest,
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

    const student = await Student.findOne({ _id: params.id, schoolId }).lean();

    if (!student) return apiNotFound('Student not found');

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      const ids = (teacher?.assignedClassIds ?? []).map((id) => id.toString());
      if (!ids.includes(student.classId.toString())) {
        return apiForbidden('You do not have access to this student');
      }
    }

    return apiSuccess({ student });
  } catch (error) {
    console.error('GET /api/students/[id] error:', error);
    return apiServerError();
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can update students');

    const schoolId = session.user.schoolId;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateStudentSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    const updates: Record<string, unknown> = {};
    const allowedFields: Array<keyof typeof parsed.data> = [
      'firstName',
      'lastName',
      'dateOfBirth',
      'gender',
      'level',
      'classId',
      'enrollmentDate',
      'guardians',
      'status',
    ];

    for (const key of allowedFields) {
      if (parsed.data[key] !== undefined) {
        updates[key] = parsed.data[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return apiBadRequest('No valid fields to update');
    }

    await connectDB();

    const student = await Student.findOneAndUpdate(
      { _id: params.id, schoolId },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!student) return apiNotFound('Student not found');

    return apiSuccess({ student });
  } catch (error) {
    console.error('PATCH /api/students/[id] error:', error);
    return apiServerError();
  }
}
