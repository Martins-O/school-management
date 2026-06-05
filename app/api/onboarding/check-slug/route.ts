import { NextRequest } from 'next/server';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import { apiSuccess, apiBadRequest, apiServerError } from '@/lib/api/response';

const querySchema = z.object({
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const parsed = querySchema.safeParse({ slug: searchParams.get('slug') });

    if (!parsed.success) {
      return apiBadRequest('Invalid slug format');
    }

    await connectDB();

    const existing = await School.findOne({ slug: parsed.data.slug })
      .select('_id')
      .lean();

    return apiSuccess({ available: !existing });
  } catch (error) {
    logger.error('onboarding', 'GET /api/onboarding/check-slug failed', error);
    return apiServerError();
  }
}
