import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import FeatureFlag from '@/lib/models/FeatureFlag';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rateLimit';
import { clearFlagCache } from '@/lib/featureFlags';
import { updateFeatureFlagSchema } from '@/lib/validation/featureFlag';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'SUPER_ADMIN') return apiForbidden('Super admin only');

    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = updateFeatureFlagSchema.safeParse(body);
    if (!parsed.success) {
      return apiBadRequest(parsed.error.issues.map((e: { message: string }) => e.message).join(', '));
    }

    const updates = parsed.data;
    if (Object.keys(updates).length === 0) {
      return apiBadRequest('No valid fields to update');
    }

    await connectDB();

    const flag = await FeatureFlag.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();

    if (!flag) return apiNotFound('Feature flag not found');

    clearFlagCache(flag.key);

    return apiSuccess({ flag });
  } catch (error) {
    logger.error('feature-flags', 'PATCH /api/admin/feature-flags/[id] failed', error);
    return apiServerError();
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'SUPER_ADMIN') return apiForbidden('Super admin only');

    const { id } = await params;

    await connectDB();
    const flag = await FeatureFlag.findByIdAndDelete(id).lean();

    if (!flag) return apiNotFound('Feature flag not found');

    clearFlagCache(flag.key);

    return apiSuccess({ deleted: true });
  } catch (error) {
    logger.error('feature-flags', 'DELETE /api/admin/feature-flags/[id] failed', error);
    return apiServerError();
  }
}
