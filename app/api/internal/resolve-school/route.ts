import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import { apiNotFound, apiServerError } from '@/lib/api/response';

const querySchema = z.object({
  slug: z.string().min(1, 'Slug is required'),
});

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const parsed = querySchema.safeParse({
    slug: searchParams.get('slug'),
  });

  if (!parsed.success) {
    return apiNotFound('Unknown tenant');
  }

  try {
    await connectDB();

    const school = await School.findOne({
      slug: parsed.data.slug,
      isActive: true,
    }).select('_id');

    if (!school) {
      return apiNotFound('Unknown tenant');
    }

    return NextResponse.json({ schoolId: school._id.toString() });
  } catch (error) {
    console.error('resolve-school error:', error);
    return apiServerError();
  }
}
