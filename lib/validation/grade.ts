import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

const gradeRecordSchema = z.object({
  studentId: z.string().regex(objectIdRegex, 'Invalid student ID'),
  score: z.number().min(0, 'Score must be 0 or greater'),
  maxScore: z.number().min(1, 'Max score must be at least 1'),
  remarks: z.string().max(500).optional().default(''),
});

export const bulkGradeSchema = z.object({
  subjectId: z.string().regex(objectIdRegex, 'Invalid subject ID'),
  classId: z.string().regex(objectIdRegex, 'Invalid class ID'),
  term: z.string().min(1, 'Term is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
  records: z.array(gradeRecordSchema).min(1, 'At least one record is required'),
});

export const gradeQuerySchema = z.object({
  studentId: z.string().regex(objectIdRegex, 'Invalid student ID').optional(),
  classId: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  subjectId: z.string().regex(objectIdRegex, 'Invalid subject ID').optional(),
  term: z.string().optional(),
  academicYear: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(200).optional().default(50),
});

export const updateGradeSchema = z.object({
  score: z.number().min(0, 'Score must be 0 or greater'),
  maxScore: z.number().min(1, 'Max score must be at least 1').optional(),
  remarks: z.string().max(500).optional(),
});

export type BulkGradeInput = z.infer<typeof bulkGradeSchema>;
export type GradeQueryInput = z.infer<typeof gradeQuerySchema>;
export type UpdateGradeInput = z.infer<typeof updateGradeSchema>;
