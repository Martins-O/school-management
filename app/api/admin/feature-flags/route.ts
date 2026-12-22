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
  apiServerError,
  apiCreated,
} from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rateLimit';
import { clearFlagCache } from '@/lib/featureFlags';
import { createFeatureFlagSchema } from '@/lib/validation/featureFlag';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'SUPER_ADMIN') return apiForbidden('Super admin only');

    await connectDB();
    const flags = await FeatureFlag.find()
      .sort({ key: 1 })
      .lean();

    return apiSuccess({ flags });
  } catch (error) {
    logger.error('feature-flags', 'GET /api/admin/feature-flags failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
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

    const parsed = createFeatureFlagSchema.safeParse(body);
    if (!parsed.success) {
      return apiBadRequest(parsed.error.issues.map((e: { message: string }) => e.message).join(', '));
    }

    const { key, ...data } = parsed.data;

    await connectDB();

    const existing = await FeatureFlag.findOne({ key }).lean();
    if (existing) {
      return apiBadRequest(`Flag with key "${key}" already exists`);
    }

    const flag = await FeatureFlag.create({ key, ...data });

    clearFlagCache(key);

    return apiCreated({ flag });
  } catch (error) {
    logger.error('feature-flags', 'POST /api/admin/feature-flags failed', error);
    return apiServerError();
  }
}
