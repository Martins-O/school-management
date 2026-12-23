import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import { apiSuccess, apiUnauthorized, apiForbidden, apiNotFound, apiServerError } from '@/lib/api/response';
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
    if (session.user.role !== 'SUPER_ADMIN') return apiForbidden();

    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiForbidden('Invalid JSON body');
    }

    const data = body as Record<string, unknown>;

    await connectDB();

    const school = await School.findById(id).select('_id name isActive').lean();
    if (!school) return apiNotFound('School not found');

    const update: Record<string, unknown> = {};
    if (typeof data.isActive === 'boolean') update.isActive = data.isActive;

    await School.updateOne({ _id: id }, { $set: update });

    return apiSuccess({
      _id: id,
      isActive: update.isActive ?? school.isActive,
    });
  } catch (error) {
    logger.error('admin/schools', 'PATCH /api/admin/schools/[id] failed', error);
    return apiServerError();
  }
}
