import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import { apiNotFound, apiForbidden, apiServerError } from '@/lib/api/response';
import { logger } from '@/lib/logger';

const querySchema = z.object({
  slug: z.string().min(1, 'Slug is required'),
});

export async function GET(request: NextRequest) {
  const token = request.headers.get('x-internal-token');
  if (token !== process.env.INTERNAL_API_TOKEN) {
    return apiForbidden('Unauthorized');
  }

  const { searchParams } = request.nextUrl;
  const parsed = querySchema.safeParse({ slug: searchParams.get('slug') });

  if (!parsed.success) {
    return apiNotFound('Unknown tenant');
  }

  try {
    await connectDB();
    const school = await School.findOne({ slug: parsed.data.slug })
      .select('_id isActive');

    if (!school) return apiNotFound('Unknown tenant');
    if (!school.isActive) return apiForbidden('This school has been deactivated');

    return NextResponse.json({ schoolId: school._id.toString() });
  } catch (error) {
    logger.error('internal', 'resolve-school failed', error);
    return apiServerError();
  }
}