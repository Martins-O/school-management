import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Class from '@/lib/models/Class';
import Student from '@/lib/models/Student';
import { updateClassSchema } from '@/lib/validation/class';
import { formatZodError } from '@/lib/validation';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can update classes');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateClassSchema.safeParse(body);
    if (!parsed.success) {
      return apiBadRequest(`Could not update class: ${formatZodError(parsed.error)}`);
    }

    const updates: Record<string, unknown> = {};
    const allowedFields = ['name', 'level', 'academicYear', 'teacherId'];

    for (const key of allowedFields) {
      if (parsed.data[key as keyof typeof parsed.data] !== undefined) {
        updates[key] = parsed.data[key as keyof typeof parsed.data];
      }
    }

    if (Object.keys(updates).length === 0) {
      return apiBadRequest('No valid fields to update');
    }

    await connectDB();

    if (updates.name || updates.academicYear) {
      const existing = await Class.findOne({
        _id: { $ne: id },
        schoolId,
        name: updates.name ?? undefined,
        academicYear: updates.academicYear ?? undefined,
      })
        .select('_id')
        .lean();

      if (existing) {
        return apiBadRequest(
          'A class with this name already exists for this academic year. Change the class name, or select a different academic year.'
        );
      }
    }

    const cls = await Class.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!cls) return apiNotFound('Class not found: it may have been deleted, or it belongs to another school.');

    return apiSuccess({ class: cls });
  } catch (error) {
    logger.error('classes', 'PATCH /api/classes/[id] failed', error);
    return apiServerError();
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can delete classes');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const enrolledCount = await Student.countDocuments({ schoolId, classId: id, status: 'ACTIVE' });
    if (enrolledCount > 0) {
      return apiBadRequest(`Cannot delete: ${enrolledCount} active student(s) still enrolled in this class`);
    }

    const cls = await Class.findOneAndDelete({ _id: id, schoolId }).lean();
    if (!cls) return apiNotFound('Class not found: it may have been deleted, or it belongs to another school.');

    return apiSuccess({ class: cls });
  } catch (error) {
    logger.error('classes', 'DELETE /api/classes/[id] failed', error);
    return apiServerError();
  }
}
