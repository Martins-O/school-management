import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Grade from '@/lib/models/Grade';
import mongoose from 'mongoose';
import { updateGradeSchema } from '@/lib/validation/grade';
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

async function checkTeacherGradeAccess(
  userId: string,
  schoolId: string,
  gradeId: string
): Promise<{ allowed: boolean; error?: string }> {
  await connectDB();

  const existing = await Grade.findOne({ _id: gradeId, schoolId }).select('subjectId').lean();
  if (!existing) return { allowed: false, error: 'Grade not found' };

  const teacher = await mongoose
    .model('User')
    .findOne({
      _id: userId,
      schoolId,
      assignedSubjectIds: existing.subjectId,
    })
    .select('_id')
    .lean();

  if (!teacher) return { allowed: false, error: 'You can only modify grades for your assigned subjects' };
  return { allowed: true };
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateGradeSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    if (session.user.role === 'TEACHER') {
      const access = await checkTeacherGradeAccess(session.user.id, schoolId, id);
      if (!access.allowed) return apiForbidden(access.error);
    }

    const grade = await Grade.findOneAndUpdate(
      { _id: id, schoolId },
      {
        $set: {
          score: parsed.data.score,
          ...(parsed.data.maxScore !== undefined && { maxScore: parsed.data.maxScore }),
          ...(parsed.data.remarks !== undefined && { remarks: parsed.data.remarks }),
        },
      },
      { new: true, runValidators: true }
    ).lean();

    if (!grade) return apiNotFound('Grade not found');

    return apiSuccess({ grade });
  } catch (error) {
    logger.error('academic/grades', 'PATCH /api/academic/grades/[id] failed', error);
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
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { id } = await params;

    if (session.user.role === 'TEACHER') {
      const access = await checkTeacherGradeAccess(session.user.id, schoolId, id);
      if (!access.allowed) return apiForbidden(access.error);
    }

    await connectDB();

    const grade = await Grade.findOneAndDelete({ _id: id, schoolId }).lean();
    if (!grade) return apiNotFound('Grade not found');

    return apiSuccess({ grade });
  } catch (error) {
    logger.error('academic/grades', 'DELETE /api/academic/grades/[id] failed', error);
    return apiServerError();
  }
}
