import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import { z } from 'zod';
import { apiSuccess, apiBadRequest, apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

const importRowSchema = z.object({
  firstname: z.string().min(1),
  lastname: z.string().min(1),
  dateofbirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  level: z.enum(['PRIMARY', 'SECONDARY']),
  classid: z.string().min(1),
  status: z.enum(['ACTIVE', 'WITHDRAWN', 'GRADUATED']).default('ACTIVE'),
  enrollmentdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  guardianname: z.string().optional(),
  guardianrelationship: z.string().optional(),
  guardianphone: z.string().optional(),
  guardianemail: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const rateLimited = rateLimit(request, 5);
    if (rateLimited) return rateLimited;

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can import students');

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
    if (rows.length > 500) return apiBadRequest('Maximum 500 students per import');

    await connectDB();

    const classes = await Class.find({ schoolId }).select('_id level name').lean();
    const classMap = new Map(classes.map((c) => [c._id.toString(), c]));

    const results: { row: number; errors: string[] }[] = [];
    const validDocs: Record<string, unknown>[] = [];
    let skipped = 0;

    for (let i = 0; i < rows.length; i++) {
      const rowErrors: string[] = [];
      const row = rows[i];

      if (!row.firstname && !row.lastname) {
        skipped++;
        continue;
      }

      const parsed = importRowSchema.safeParse(row);
      if (!parsed.success) {
        results.push({ row: i + 2, errors: parsed.error.issues.map((e) => e.message) });
        continue;
      }

      const data = parsed.data;
      const cls = classMap.get(data.classid);

      if (!cls) {
        results.push({ row: i + 2, errors: [`Class "${data.classid}" not found in your school`] });
        continue;
      }

      if (cls.level !== data.level) {
        results.push({ row: i + 2, errors: [`Level "${data.level}" does not match class level "${cls.level}"`] });
        continue;
      }

      const guardians: { name: string; relationship: string; phone: string; email: string }[] = [];
      if (data.guardianname || data.guardianphone) {
        guardians.push({
          name: data.guardianname || '',
          relationship: data.guardianrelationship || 'Guardian',
          phone: data.guardianphone || '',
          email: data.guardianemail || '',
        });
      }

      validDocs.push({
        schoolId,
        firstName: data.firstname,
        lastName: data.lastname,
        dateOfBirth: new Date(data.dateofbirth),
        gender: data.gender,
        level: data.level,
        classId: data.classid,
        enrollmentDate: data.enrollmentdate ? new Date(data.enrollmentdate) : new Date(),
        guardians,
        status: data.status,
      });
    }

    let created = 0;
    if (validDocs.length > 0) {
      const inserted = await Student.insertMany(validDocs, { ordered: false });
      created = inserted.length;
    }

    return apiSuccess({
      created,
      skipped,
      errors: results,
      totalRows: rows.length,
    });
  } catch (error) {
    logger.error('students/import', 'POST /api/students/import failed', error);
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
