import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import ReportCardTemplate from '@/lib/models/ReportCardTemplate';
import { bulkExportSchema } from '@/lib/validation/reportCard';
import { aggregateReportCard } from '@/lib/reportCard/aggregateData';
import { buildReportCardHtml } from '@/lib/reportCard/pdfTemplate';
import { proxyToRender } from '@/lib/reportCard/proxyToRender';
import { generateZip, type PdfEntry } from '@/lib/reportCard/generateZip';
import type { IReportCardTemplate } from '@/types/reportCardTemplate';
import {
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can bulk export');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = bulkExportSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    const { classId, term, academicYear } = parsed.data;

    await connectDB();

    const students = await Student.find({ schoolId, classId, status: 'ACTIVE' })
      .select('firstName lastName')
      .sort({ firstName: 1 })
      .lean();

    if (students.length === 0) return apiNotFound('No active students in this class');

    const rawTemplate = await ReportCardTemplate.findOne({ schoolId }).lean();
    const tpl: IReportCardTemplate = rawTemplate
      ? {
          _id: rawTemplate._id.toString(),
          schoolId: rawTemplate.schoolId.toString(),
          logoUrl: rawTemplate.logoUrl ?? '',
          headerText: rawTemplate.headerText,
          footerText: rawTemplate.footerText ?? '',
          columnLabels: rawTemplate.columnLabels,
          showAttendanceSummary: rawTemplate.showAttendanceSummary,
          createdAt: rawTemplate.createdAt ?? new Date(),
          updatedAt: rawTemplate.updatedAt ?? new Date(),
        }
      : {
          _id: '',
          schoolId,
          logoUrl: '',
          headerText: 'School Report Card',
          footerText: '',
          columnLabels: { subject: 'Subject', score: 'Score', grade: 'Grade', remarks: 'Remarks' },
          showAttendanceSummary: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

    const results = await Promise.allSettled(
      students.map(async (s) => {
        const studentId = s._id.toString();
        const data = await aggregateReportCard(schoolId, studentId, term, academicYear);
        const html = buildReportCardHtml(data, tpl);
        const pdf = await proxyToRender(html);
        const filename = `report-card-${data.student.firstName.toLowerCase()}-${data.student.lastName.toLowerCase()}-${term.replace(/\s+/g, '-')}-${academicYear.replace('/', '-')}.pdf`;
        return { filename, buffer: pdf };
      })
    );

    const pdfEntries: PdfEntry[] = results
      .filter((r) => r.status === 'fulfilled')
      .map((r) => (r as PromiseFulfilledResult<PdfEntry>).value);

    if (pdfEntries.length === 0) {
      return apiServerError('Failed to generate any report cards');
    }

    const zip = await generateZip(pdfEntries);

    return new Response(new Uint8Array(zip), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="report-cards-${classId.slice(-6)}-${term.replace(/\s+/g, '-')}.zip"`,
        'Content-Length': zip.length.toString(),
      },
    });
  } catch (error) {
    logger.error('report-cards', 'POST /api/report-cards/export/bulk failed', error);
    return apiServerError();
  }
}


