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
import {
  matrixToImportTable,
  parseCsvMatrix,
  validateImportHeader,
} from '@/lib/import/studentImport';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_ROWS = 500;

const isoDate = z
  .string()
  .trim()
  .regex(
    /^\d{4}-\d{2}-\d{2}$/,
    'must use the date format YYYY-MM-DD (for example 2010-05-15)'
  )
  .refine((value) => {
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'is not a real calendar date (check the month and day)');

const importRowSchema = z.object({
  firstname: z.string().trim().min(1, 'firstname is required').max(100, 'firstname must be 100 characters or fewer'),
  lastname: z.string().trim().min(1, 'lastname is required').max(100, 'lastname must be 100 characters or fewer'),
  dateofbirth: isoDate,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], {
    message: 'gender must be MALE, FEMALE or OTHER',
  }),
  level: z.enum(['PRIMARY', 'SECONDARY'], {
    message: 'level must be PRIMARY or SECONDARY',
  }),
  classid: z.string().optional().default(''),
  classname: z.string().optional().default(''),
  status: z
    .enum(['ACTIVE', 'WITHDRAWN', 'GRADUATED'], {
      message: 'status must be ACTIVE, WITHDRAWN or GRADUATED',
    })
    .optional()
    .default('ACTIVE'),
  enrollmentdate: isoDate.optional(),
  guardianname: z.string().max(200, 'guardianname must be 200 characters or fewer').optional(),
  guardianrelationship: z.string().max(100).optional(),
  guardianphone: z.string().max(50).optional(),
  guardianemail: z
    .string()
    .trim()
    .max(200, 'guardianemail must be 200 characters or fewer')
    .refine(
      (value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      'guardianemail must be a valid email address, or left empty'
    )
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request, 5);
    if (rateLimited) return rateLimited;

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can import students');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let file: Blob & { name?: string; type?: string };
    try {
      const formData = await request.formData();
      const value = formData.get('file');
      if (!value || typeof value === 'string') {
        return apiBadRequest(
          'No file was received. Choose a CSV or PDF file, then upload it again (form field name must be "file").'
        );
      }
      file = value as Blob & { name?: string; type?: string };
    } catch {
      return apiBadRequest(
        'Invalid upload. Send a CSV or PDF file as multipart/form-data with the field name "file".'
      );
    }

    if (file.size === 0) {
      return apiBadRequest('The selected file is empty (0 bytes). Add student rows and upload it again.');
    }
    if (file.size > MAX_FILE_BYTES) {
      return apiBadRequest(
        `The file is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). The maximum size is 5 MB.`
      );
    }

    const fileName = (file.name ?? '').toLowerCase();
    const buffer = new Uint8Array(await file.arrayBuffer());
    const isCsv =
      fileName.endsWith('.csv') ||
      file.type === 'text/csv' ||
      file.type === 'text/plain' ||
      file.type === 'application/vnd.ms-excel';

    if (!isCsv) {
      return apiBadRequest(
        'Unsupported file type. Upload a .csv file. Excel (.xlsx) files are not supported: save the sheet as CSV first.'
      );
    }

    const csvText = new TextDecoder('utf-8').decode(buffer).replace(/^\uFEFF/, '');
    const matrix: string[][] = parseCsvMatrix(csvText);

    const { header, rows } = matrixToImportTable(matrix);

    const headerProblem = validateImportHeader(header);
    if (headerProblem) return apiBadRequest(headerProblem);

    if (rows.length === 0) {
      return apiBadRequest(
        'The file is empty: it has a header row but no student rows. Add at least one student below the header row.'
      );
    }
    if (rows.length > MAX_ROWS) {
      return apiBadRequest(
        `Maximum ${MAX_ROWS} students per import, but this file has ${rows.length} student rows. Split the file into smaller files and upload them one at a time.`
      );
    }

    await connectDB();

    const classes = await Class.find({ schoolId }).select('_id level name').lean();
    const classMapById = new Map(classes.map((c) => [String(c._id), c]));
    const classMapByName = new Map(
      classes.map((c) => [String((c as unknown as { name?: string }).name ?? '').trim().toLowerCase(), c])
    );

    const results: { row: number; errors: string[] }[] = [];
    const validDocs: Record<string, unknown>[] = [];
    const validRowNumbers: number[] = [];
    let skipped = 0;

    for (let i = 0; i < rows.length; i += 1) {
      const rowNumber = i + 2; // header is row 1
      const row = rows[i];

      if (!row.firstname && !row.lastname) {
        skipped += 1;
        continue;
      }

      // Normalise known enum fields so "male" and "primary" also work.
      const normalised = {
        ...row,
        gender: (row.gender ?? '').toUpperCase(),
        level: (row.level ?? '').toUpperCase(),
        status: row.status ? row.status.toUpperCase() : undefined,
      };

      const parsed = importRowSchema.safeParse(normalised);
      const rowErrors: string[] = [];
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          rowErrors.push(issue.message);
        }
      }

      const classRef = (row.classid || row.classname || '').trim();
      if (!classRef) {
        rowErrors.push('classid or classname is required (for example the class name "Primary 1A")');
      }

      let cls: (typeof classes)[number] | undefined;
      if (classRef) {
        cls =
          (row.classid ? classMapById.get(row.classid.trim()) : undefined) ||
          classMapByName.get((row.classname || row.classid || '').trim().toLowerCase());
        if (!cls && parsed.success) {
          rowErrors.push(
            `Class "${classRef}" was not found in your school. Use the exact class name from the Classes page, or the class ID from the export file.`
          );
        }
      }

      if (parsed.success && cls && cls.level !== parsed.data.level) {
        rowErrors.push(
          `Level "${parsed.data.level}" does not match class level "${cls.level}" for class "${classRef}". Change the level or pick a class in the ${parsed.data.level} stream.`
        );
      }

      if (rowErrors.length > 0) {
        results.push({ row: rowNumber, errors: rowErrors });
        continue;
      }

      if (!parsed.success || !cls) continue;
      const data = parsed.data;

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
        classId: cls._id,
        enrollmentDate: data.enrollmentdate ? new Date(data.enrollmentdate) : new Date(),
        guardians,
        status: data.status,
      });
      validRowNumbers.push(rowNumber);
    }

    let created = 0;
    if (validDocs.length > 0) {
      try {
        const inserted = await Student.insertMany(validDocs, { ordered: false });
        created = inserted.length;
      } catch (insertError) {
        const bulk = insertError as {
          insertedDocs?: unknown[];
          writeErrors?: { index: number; errmsg?: string; code?: number }[];
          result?: { insertedCount?: number };
        };
        const writeErrors = bulk.writeErrors ?? [];
        if (writeErrors.length === 0) throw insertError;

        created = Array.isArray(bulk.insertedDocs)
          ? bulk.insertedDocs.length
          : bulk.result?.insertedCount ?? Math.max(0, validDocs.length - writeErrors.length);

        for (const we of writeErrors) {
          const rowNumber = validRowNumbers[we.index] ?? we.index + 2;
          const isDuplicate = we.code === 11000 || /E11000|duplicate key/i.test(we.errmsg ?? '');
          results.push({
            row: rowNumber,
            errors: [
              isDuplicate
                ? 'A student with the same first name, last name and date of birth already exists in this school. Change one of those values if this is a different student.'
                : `Could not save this row: ${we.errmsg ?? 'database error'}`,
            ],
          });
        }
      }
    }

    results.sort((a, b) => a.row - b.row);

    return apiSuccess({
      created,
      skipped,
      errors: results,
      totalRows: rows.length,
    });
  } catch (error) {
    logger.error('students/import', 'POST /api/students/import failed', error);
    return apiServerError('Import failed on the server. Check that the file is valid, then try again. If it still fails, contact support.');
  }
}
