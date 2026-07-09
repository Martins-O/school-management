import { NextRequest } from 'next/server';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import User from '@/lib/models/User';
import { onboardingSchema } from '@/lib/validation/onboarding';
import {
  apiCreated,
  apiBadRequest,
  apiConflict,
  apiServerError,
} from '@/lib/api/response';
import { rateLimitDb } from '@/lib/api/rateLimit';
import { queueEmail } from '@/lib/email/sendEmail';
import { buildSchoolWelcomeHtml } from '@/lib/email/templates/schoolWelcome';
import { provisionDefaults } from '@/lib/onboarding/provisionDefaults';

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimitDb(request, 3);
    if (rateLimited) return rateLimited;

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
      passwordHash: admin.password,
      role: 'ADMIN',
      isActive: true,
    } as Record<string, unknown>);

    try {
      const domain = process.env.NEXT_PUBLIC_APP_DOMAIN || 'localhost:3000';
      const loginUrl = `http://${slug}.${domain}/auth/login`;
      const systemAddress = process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com';

      await queueEmail({
        schoolId: school._id.toString(),
        to: [admin.email],
        from: `"${name}" <${systemAddress}>`,
        subject: `Welcome to ${name} — Your School Portal is Ready`,
        html: buildSchoolWelcomeHtml({
          schoolName: name,
          adminName: `${admin.firstName} ${admin.lastName}`,
          loginUrl,
        }),
      });
    } catch (e) {
      logger.warn('onboarding', 'Failed to send welcome email', e);
    }

    try {
      await provisionDefaults(school._id.toString(), name);
    } catch (e) {
      logger.warn('onboarding', 'Failed to provision defaults', e);
    }

    return apiCreated({ slug });
  } catch (error) {
    logger.error('onboarding', 'POST /api/onboarding failed', error);
    return apiServerError();
  }
}
