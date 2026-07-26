import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rateLimit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    await connectDB();

    if (session.user.role === 'SUPER_ADMIN') {
      const schools = await School.find({ isActive: true })
        .select('name slug rateLimitConfig')
        .sort({ name: 1 })
        .lean();

      return apiSuccess({ schools });
    }

    if (session.user.role === 'ADMIN' && session.user.schoolId) {
      const school = await School.findById(session.user.schoolId)
        .select('name slug rateLimitConfig')
        .lean();

      if (!school) return apiNotFound('School not found');

      return apiSuccess({ school });
    }

    return apiForbidden('Insufficient permissions');
  } catch (error) {
    logger.error('rate-limits', 'GET /api/admin/rate-limits failed', error);
    return apiServerError();
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const rateLimited = rateLimit(request);
    if (rateLimited) return rateLimited;

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'SUPER_ADMIN') return apiForbidden('Super admin only');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    if (typeof body !== 'object' || body === null) {
      return apiBadRequest('Invalid request body');
    }

    const b = body as Record<string, unknown>;
    const schoolId = b.schoolId as string | undefined;

    if (!schoolId || typeof schoolId !== 'string') {
      return apiBadRequest('schoolId is required');
    }

    const updates: Record<string, unknown> = {};

    if (typeof b.requestsPerMinute === 'number') {
      const val = Math.min(10000, Math.max(10, b.requestsPerMinute));
      updates['rateLimitConfig.requestsPerMinute'] = val;
    }
    if (typeof b.burstLimit === 'number') {
      const val = Math.min(500, Math.max(1, b.burstLimit));
      updates['rateLimitConfig.burstLimit'] = val;
    }

    if (Object.keys(updates).length === 0) {
      return apiBadRequest('No valid fields to update');
    }

    await connectDB();

    const school = await School.findByIdAndUpdate(
      schoolId,
      { $set: updates },
      { new: true }
    )
      .select('name slug rateLimitConfig')
      .lean();

    if (!school) return apiNotFound('School not found');

    return apiSuccess({ school });
  } catch (error) {
    logger.error('rate-limits', 'PATCH /api/admin/rate-limits failed', error);
    return apiServerError();
  }
}
