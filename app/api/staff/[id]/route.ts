import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import ClassModel from '@/lib/models/Class';
import Subject from '@/lib/models/Subject';
import { updateStaffSchema } from '@/lib/validation/staff';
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

    const filter: Record<string, unknown> = {
      _id: id,
      schoolId,
    };

    if (session.user.role === 'TEACHER') {
      filter._id = session.user.id;
    }

    const user = await User.findOne(filter).select('-passwordHash').lean();

    if (!user) return apiNotFound('Staff member not found');

    return apiSuccess({ staff: user });
  } catch (error) {
    logger.error('staff', 'GET /api/staff/[id] failed', error);
    return apiServerError();
  }
}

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
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can update staff');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateStaffSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    const updates: Record<string, unknown> = {};
    const allowedFields = [
      'firstName',
      'lastName',
      'email',
      'role',
      'assignedClassIds',
      'assignedSubjectIds',
      'isActive',
    ];

    for (const key of allowedFields) {
      if (parsed.data[key as keyof typeof parsed.data] !== undefined) {
        updates[key] = parsed.data[key as keyof typeof parsed.data];
      }
    }

    if (Object.keys(updates).length === 0) {
      return apiBadRequest('No valid fields to update');
    }

    await connectDB();

    if (updates.email) {
      const existing = await User.findOne({
        _id: { $ne: id },
        schoolId,
        email: updates.email,
      })
        .select('_id')
        .lean();

      if (existing) {
        return apiBadRequest('A user with this email already exists in your school');
      }
    }

    // Re-assignments must reference resources owned by this school (DATA-03).
    const updatedClassIds = updates.assignedClassIds as string[] | undefined;
    const updatedSubjectIds = updates.assignedSubjectIds as string[] | undefined;

    if (updatedClassIds && updatedClassIds.length > 0) {
      const found = await ClassModel.countDocuments({
        _id: { $in: updatedClassIds },
        schoolId,
      });
      if (found !== updatedClassIds.length) {
        return apiBadRequest('One or more assigned classes do not belong to your school');
      }
    }

    if (updatedSubjectIds && updatedSubjectIds.length > 0) {
      const found = await Subject.countDocuments({
        _id: { $in: updatedSubjectIds },
        schoolId,
      });
      if (found !== updatedSubjectIds.length) {
        return apiBadRequest('One or more assigned subjects do not belong to your school');
      }
    }

    const user = await User.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select('-passwordHash')
      .lean();

    if (!user) return apiNotFound('Staff member not found');

    return apiSuccess({ staff: user });
  } catch (error) {
    logger.error('staff', 'PATCH /api/staff/[id] failed', error);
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
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can deactivate staff');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const user = await User.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: { isActive: false } },
      { new: true }
    )
      .select('-passwordHash')
      .lean();

    if (!user) return apiNotFound('Staff member not found');

    return apiSuccess({ staff: user });
  } catch (error) {
    logger.error('staff', 'DELETE /api/staff/[id] failed', error);
    return apiServerError();
  }
}
