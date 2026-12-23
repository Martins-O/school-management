import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import ReportCardTemplate from '@/lib/models/ReportCardTemplate';
import { reportCardQuerySchema } from '@/lib/validation/reportCard';
import { aggregateReportCard } from '@/lib/reportCard/aggregateData';
import { buildReportCardHtml } from '@/lib/reportCard/pdfTemplate';
import { proxyToRender } from '@/lib/reportCard/proxyToRender';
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

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { studentId } = await params;

    const { searchParams } = request.nextUrl;
    const parsed = reportCardQuerySchema.safeParse({
      term: searchParams.get('term'),
      academicYear: searchParams.get('academicYear'),
    });

    if (!parsed.success) return apiBadRequest('Term and academicYear are required');

    const { term, academicYear } = parsed.data;

    await connectDB();

    const student = await Student.findOne({ _id: studentId, schoolId })
      .select('firstName lastName classId')
      .lean();
    if (!student) return apiNotFound('Student not found');

    if (session.user.role === 'TEACHER') {
      const teacher = await User.findOne({ _id: session.user.id, schoolId })
        .select('assignedClassIds')
        .lean();

      const allowed = (teacher?.assignedClassIds ?? []).map((id) => id.toString());
      if (!allowed.includes(student.classId.toString())) {
        return apiForbidden('You can only export report cards for your assigned classes');
      }
    }

    const data = await aggregateReportCard(schoolId, studentId, term, academicYear);

    const rawTemplate = await ReportCardTemplate.findOne({ schoolId }).lean();
    const tmpl: IReportCardTemplate = rawTemplate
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

    const html = buildReportCardHtml(data, tmpl);
    const pdf = await proxyToRender(html);

    const filename = `report-card-${data.student.firstName.toLowerCase()}-${data.student.lastName.toLowerCase()}-${term.replace(/\s+/g, '-')}-${academicYear.replace('/', '-')}.pdf`;

    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': pdf.length.toString(),
      },
    });
  } catch (error) {
    logger.error('report-cards', 'POST /api/report-cards/[studentId]/export failed', error);
    return apiServerError();
  }
}
