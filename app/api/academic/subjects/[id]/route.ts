import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Subject from '@/lib/models/Subject';
import { updateSubjectSchema } from '@/lib/validation/subject';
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
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateSubjectSchema.safeParse(
      typeof body === 'object' && body !== null && typeof (body as { code?: unknown }).code === 'string'
        ? { ...(body as Record<string, unknown>), code: ((body as { code: string }).code).trim().toUpperCase() }
        : body
    );
    if (!parsed.success) {
      return apiBadRequest(`Could not update subject: ${formatZodError(parsed.error)}`);
    }

    await connectDB();

    const subject = await Subject.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).lean();

    if (!subject) return apiNotFound('Subject not found');

    return apiSuccess({ subject });
  } catch (error) {
    logger.error('academic/subjects', 'PATCH /api/academic/subjects/[id] failed', error);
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
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { id } = await params;

    await connectDB();

    const subject = await Subject.findOneAndUpdate(
      { _id: id, schoolId },
      { $set: { isActive: false } },
      { new: true }
    ).lean();

    if (!subject) return apiNotFound('Subject not found');

    return apiSuccess({ subject });
  } catch (error) {
    logger.error('academic/subjects', 'DELETE /api/academic/subjects/[id] failed', error);
    return apiServerError();
  }
}
