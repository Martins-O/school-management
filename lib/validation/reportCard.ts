import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

export const reportCardTemplateSchema = z.object({
  logoUrl: z.string().optional().nullable(),
  headerText: z.string().min(1, 'Header text is required').max(200),
  footerText: z.string().max(500).optional().nullable(),
  columnLabels: z.object({
    subject: z.string().min(1).max(50).default('Subject'),
    score: z.string().min(1).max(50).default('Score'),
    grade: z.string().min(1).max(50).default('Grade'),
    remarks: z.string().min(1).max(50).default('Remarks'),
  }).default({ subject: 'Subject', score: 'Score', grade: 'Grade', remarks: 'Remarks' }),
  showAttendanceSummary: z.boolean().default(true),
});

export const reportCardQuerySchema = z.object({
  term: z.string().min(1, 'Term is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
});

export const bulkExportSchema = z.object({
  classId: z.string().regex(objectIdRegex, 'Invalid class ID'),
  term: z.string().min(1, 'Term is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
});

export type ReportCardTemplateInput = z.infer<typeof reportCardTemplateSchema>;
export type ReportCardQueryInput = z.infer<typeof reportCardQuerySchema>;
export type BulkExportInput = z.infer<typeof bulkExportSchema>;
