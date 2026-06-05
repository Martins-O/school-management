import { NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import User from '@/lib/models/User';
import { onboardingSchema } from '@/lib/validation/onboarding';
import {
  apiCreated,
  apiBadRequest,
  apiConflict,
  apiTooMany,
  apiServerError,
} from '@/lib/api/response';

const RATE_LIMIT_WINDOW = 60_000;
const RATE_LIMIT_MAX = 3;

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function getRateLimitKey(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1'
  );
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }

  entry.count++;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    const ip = getRateLimitKey(request);
    if (!checkRateLimit(ip)) {
      return apiTooMany('Too many onboarding attempts. Please try again later.');
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return apiBadRequest(firstError.message);
    }

    const { name, type, address, contactEmail, slug, currency, academicYearConfig, gradingConfig, admin } =
      parsed.data;

    await connectDB();

    const existingSlug = await School.findOne({ slug }).select('_id').lean();
    if (existingSlug) {
      return apiConflict('This subdomain is already taken');
    }

    const passwordHash = await bcrypt.hash(admin.password, 12);

    const school = await School.create({
      name,
      type,
      address,
      contactEmail,
      slug,
      currency,
      academicYearConfig: {
        currentYear: academicYearConfig.currentYear,
        terms: academicYearConfig.terms.map((t) => ({
          name: t.name,
          startDate: new Date(t.startDate),
          endDate: new Date(t.endDate),
        })),
      },
      gradingConfig: {
        mode: gradingConfig.mode,
        ...(gradingConfig.mode === 'LETTER' && gradingConfig.boundaries
          ? { boundaries: gradingConfig.boundaries }
          : {}),
      },
      isActive: true,
    } as Record<string, unknown>);

    await User.create({
      schoolId: school._id,
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    } as Record<string, unknown>);

    return apiCreated({ slug });
  } catch (error) {
    logger.error('onboarding', 'POST /api/onboarding failed', error);
    return apiServerError();
  }
}
