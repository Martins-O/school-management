import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import ReportCardTemplate from '@/lib/models/ReportCardTemplate';
import { reportCardTemplateSchema } from '@/lib/validation/reportCard';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    await connectDB();

    const template = await ReportCardTemplate.findOne({ schoolId }).lean();

    if (!template) {
      return apiSuccess({
        template: {
          logoUrl: '',
          headerText: 'School Report Card',
          footerText: '',
          columnLabels: { subject: 'Subject', score: 'Score', grade: 'Grade', remarks: 'Remarks' },
          showAttendanceSummary: true,
        },
      });
    }

    return apiSuccess({ template });
  } catch (error) {
    logger.error('report-cards', 'GET /api/report-cards/template failed', error);
    return apiServerError();
  }
}

export async function PUT(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = reportCardTemplateSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    await connectDB();

    const { logoUrl, headerText, footerText, columnLabels, showAttendanceSummary } = parsed.data;

    const template = await ReportCardTemplate.findOneAndUpdate(
      { schoolId },
      {
        $set: {
          logoUrl: logoUrl ?? '',
          headerText,
          footerText: footerText ?? '',
          columnLabels,
          showAttendanceSummary,
        },
      },
      { upsert: true, new: true }
    ).lean();

    return apiSuccess({ template });
  } catch (error) {
    logger.error('report-cards', 'PUT /api/report-cards/template failed', error);
    return apiServerError();
  }
}
