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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = rateLimit(request);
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

    await connectDB();

    const existing = await Grade.findOne({ _id: id, schoolId }).select('subjectId').lean();
    if (!existing) return apiNotFound('Grade not found');

    if (session.user.role === 'TEACHER') {
      const teacher = await mongoose
        .model('User')
        .findOne({
          _id: session.user.id,
          schoolId,
          assignedSubjectIds: existing.subjectId,
        })
        .select('_id')
        .lean();

      if (!teacher) return apiForbidden('You can only edit grades for your assigned subjects');
    }

    const grade = await Grade.findOneAndUpdate(
      { _id: id, schoolId },
      {
        $set: {
          score: parsed.data.score,
          ...(parsed.data.maxScore !== undefined && { maxScore: parsed.data.maxScore }),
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
