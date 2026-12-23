import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import School from '@/lib/models/School';
import { z } from 'zod';
import { apiSuccess, apiBadRequest, apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';
import { buildLoginUrl } from '@/lib/email/notificationHelpers';
import { buildWelcomeTeacherHtml } from '@/lib/email/templates/welcomeTeacher';
import { notify } from '@/lib/notification';
import { processEmailQueue } from '@/lib/email/processQueue';

const importRowSchema = z.object({
  firstname: z.string().min(1),
  lastname: z.string().min(1),
  email: z.string().email(),
  role: z.enum(['ADMIN', 'TEACHER']),
  assignedclassids: z.string().optional(),
  assignedsubjectids: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request, 5);
    if (rateLimited) return rateLimited;

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can import staff');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let csvText: string;
    try {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || typeof file === 'string') {
        return apiBadRequest('CSV file is required');
      }
      csvText = await (file as Blob).text();
    } catch {
      return apiBadRequest('Invalid form data. Send a CSV file as multipart/form-data with field name "file"');
    }

    const rows = parseCsv(csvText);
    if (rows.length === 0) return apiBadRequest('CSV file is empty');
    if (rows.length > 100) return apiBadRequest('Maximum 100 staff per import');

    await connectDB();

    const school = await School.findById(schoolId).select('name slug').lean();
    const schoolName = (school as unknown as { name?: string })?.name ?? 'Your School';
    const schoolSlug = (school as unknown as { slug?: string })?.slug ?? '';

    const existingEmails = new Set(
      (await User.find({ schoolId }).select('email').lean()).map(
        (u) => (u as unknown as { email: string }).email.toLowerCase()
      )
    );

    const results: { row: number; errors: string[] }[] = [];
    const credentials: { email: string; tempPassword: string }[] = [];
    let created = 0;
    let skipped = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      if (!row.firstname && !row.lastname && !row.email) {
        skipped++;
        continue;
      }

      const parsed = importRowSchema.safeParse(row);
      if (!parsed.success) {
        results.push({ row: i + 2, errors: parsed.error.issues.map((e) => e.message) });
        continue;
      }

      const data = parsed.data;
      const normalizedEmail = data.email.toLowerCase();

      if (existingEmails.has(normalizedEmail)) {
        results.push({ row: i + 2, errors: [`Email "${data.email}" already exists`] });
        continue;
      }

      const tempPassword = crypto.randomUUID().slice(0, 12);

      const assignedClassIds = data.assignedclassids
        ? data.assignedclassids.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
      const assignedSubjectIds = data.assignedsubjectids
        ? data.assignedsubjectids.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

      const user = await User.create({
        schoolId,
        firstName: data.firstname,
        lastName: data.lastname,
        email: normalizedEmail,
        passwordHash: tempPassword,
        role: data.role,
        assignedClassIds,
        assignedSubjectIds,
        isActive: true,
      });

      existingEmails.add(normalizedEmail);
      credentials.push({ email: normalizedEmail, tempPassword });
      created++;

      try {
        const loginUrl = buildLoginUrl(schoolSlug);
        await notify({
          schoolId: schoolId.toString(),
          type: 'STAFF_CREATED',
          title: 'Welcome to the Team',
          message: `Your account has been created at ${schoolName}.`,
          recipients: [
            {
              userId: user._id.toString(),
              email: normalizedEmail,
            },
          ],
          email: {
            subject: `Welcome to ${schoolName}`,
            html: buildWelcomeTeacherHtml({
              schoolName,
              teacherName: `${data.firstname} ${data.lastname}`,
              email: normalizedEmail,
              temporaryPassword: tempPassword,
              loginUrl,
            }),
          },
        });
      } catch (notifyErr) {
        logger.warn('staff/import', `Failed to send welcome email to ${normalizedEmail}`, notifyErr);
      }
    }

    try {
      await processEmailQueue();
    } catch {
      logger.warn('staff/import', 'Email queue processing skipped after import');
    }

    return apiSuccess({
      created,
      skipped,
      errors: results,
      totalRows: rows.length,
      credentials,
    });
  } catch (error) {
    logger.error('staff/import', 'POST /api/staff/import failed', error);
    return apiServerError();
  }
}

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];

  const header = parseCsvRow(lines[0]).map((h) => h.trim().toLowerCase().replace(/[^a-z]+/g, ''));
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvRow(lines[i]);
    if (values.length === 0) continue;
    const row: Record<string, string> = {};
    for (let j = 0; j < header.length; j++) {
      row[header[j]] = values[j] ?? '';
    }
    rows.push(row);
  }

  return rows;
}

function parseCsvRow(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        values.push(current);
        current = '';
      } else if (ch === '\r' || ch === '\n') {
        break;
      } else {
        current += ch;
      }
    }
  }
  values.push(current);
  return values;
}
