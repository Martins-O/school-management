import { z } from 'zod';

export type ValidationErrors = Record<string, string[]>;

const isoDateRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

export const dateString = z.string().min(1, 'Date is required').refine((val) => {
  if (!isoDateRegex.test(val)) return false;
  const d = new Date(val);
  return !isNaN(d.getTime());
}, 'Invalid date format. Use ISO 8601 (YYYY-MM-DD).');

/**
 * Turn a Zod error into one readable sentence for API clients.
 * Example: "firstName: First name is required; classId: Select a class".
 */
export function formatZodError(error: z.ZodError, maxIssues = 6): string {
  const labels: Record<string, string> = {
    firstName: 'First name',
    lastName: 'Last name',
    dateOfBirth: 'Date of birth',
    enrollmentDate: 'Enrolment date',
    classId: 'Class',
    academicYear: 'Academic year',
    teacherId: 'Class teacher',
    guardians: 'Guardians',
    name: 'Name',
    code: 'Subject code',
    level: 'Level',
    status: 'Status',
    gender: 'Gender',
    records: 'Attendance records',
    date: 'Date',
    subjectId: 'Subject',
    studentId: 'Student',
  };

  const parts = error.issues.slice(0, maxIssues).map((issue) => {
    const rawPath = issue.path.map((p) => String(p)).filter((p) => !/^\d+$/.test(p));
    if (rawPath.length === 0) return issue.message;
    const key = rawPath[rawPath.length - 1];
    const label = labels[key] ?? rawPath.join('.');
    return `${label}: ${issue.message}`;
  });

  if (error.issues.length > maxIssues) {
    parts.push(`and ${error.issues.length - maxIssues} more problem(s)`);
  }

  return parts.join('; ');
}

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: ValidationErrors };

export function getFieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map((p) => String(p)).join('.') || '_root';
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}

export function validateSchema<T>(
  schema: z.ZodType<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: ValidationErrors = {};

  for (const issue of result.error.issues) {
    const path = issue.path.join('.') || '_root';
    if (!errors[path]) {
      errors[path] = [];
    }
    errors[path].push(issue.message);
  }

  return { success: false, errors };
}
