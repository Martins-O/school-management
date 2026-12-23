import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import {
  updateSchoolProfileSchema,
  updateAcademicYearSchema,
  updateGradingConfigSchema,
  updateActiveStatusSchema,
} from '@/lib/validation/school';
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

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const school = await School.findById(schoolId)
      .select('name type currency address contactEmail slug academicYearConfig gradingConfig isActive')
      .lean();

    if (!school) return apiNotFound('School not found');

    return apiSuccess({ school });
  } catch (error) {
    logger.error('school', 'GET /api/school failed', error);
    return apiServerError();
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can update school settings');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    if (typeof body !== 'object' || body === null) {
      return apiBadRequest('Invalid request body');
    }

    const updates: Record<string, unknown> = {};
    const b = body as Record<string, unknown>;

    if (b.isActive !== undefined) {
      const parsed = updateActiveStatusSchema.safeParse(b);
      if (!parsed.success) return apiBadRequest('Invalid activation status');
      updates.isActive = parsed.data.isActive;
    }

    if (b.name !== undefined || b.address !== undefined || b.contactEmail !== undefined) {
      const parsed = updateSchoolProfileSchema.safeParse(b);
      if (!parsed.success) {
        const firstError = parsed.error.issues[0];
        return apiBadRequest(firstError.message);
      }
      Object.assign(updates, parsed.data);
    }

    if (b.academicYearConfig !== undefined) {
      const parsed = updateAcademicYearSchema.safeParse(b.academicYearConfig);
      if (!parsed.success) {
        const firstError = parsed.error.issues[0];
        return apiBadRequest(firstError.message);
      }
      updates.academicYearConfig = {
        currentYear: parsed.data.currentYear,
        terms: parsed.data.terms.map((t) => ({
          name: t.name,
          startDate: new Date(t.startDate),
          endDate: new Date(t.endDate),
        })),
      };
    }

    if (b.gradingConfig !== undefined) {
      const parsed = updateGradingConfigSchema.safeParse(b.gradingConfig);
      if (!parsed.success) {
        const firstError = parsed.error.issues[0];
        return apiBadRequest(firstError.message);
      }
      updates.gradingConfig = {
        mode: parsed.data.mode,
        ...(parsed.data.mode === 'LETTER' && parsed.data.boundaries
          ? { boundaries: parsed.data.boundaries }
          : {}),
      };
    }

    if (b.slug !== undefined) {
      return apiBadRequest('Subdomain cannot be changed');
    }

    if (Object.keys(updates).length === 0) {
      return apiBadRequest('No valid fields to update');
    }

    await connectDB();

    const school = await School.findByIdAndUpdate(schoolId, { $set: updates }, { new: true })
      .select('name type currency address contactEmail slug academicYearConfig gradingConfig isActive')
      .lean();

    if (!school) return apiNotFound('School not found');

    return apiSuccess({ school });
  } catch (error) {
    logger.error('school', 'PATCH /api/school failed', error);
    return apiServerError();
  }
}
