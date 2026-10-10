import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

/** Mirrors the schema bounds so invalid values never reach the database. */
const MAX_SCORE = 100_000;

const gradeRecordSchema = z
  .object({
    studentId: z.string().regex(objectIdRegex, 'Invalid student ID'),
    score: z.number().min(0, 'Score must be 0 or greater').max(MAX_SCORE, 'Score is unrealistically high'),
    maxScore: z.number().min(1, 'Max score must be at least 1').max(MAX_SCORE, 'Max score is unrealistically high'),
    remarks: z.string().max(500).optional().default(''),
  })
  // Grades are legally required record-keeping. Without this, `score: 500` with
  // `maxScore: 10` was accepted and produced a 5000% result, which then fell
  // through every grade boundary and rendered as "F" on the report card.
  .refine((r) => r.score <= r.maxScore, {
    message: 'Score cannot exceed the maximum score',
    path: ['score'],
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

export const updateGradeSchema = z
  .object({
    score: z.number().min(0, 'Score must be 0 or greater').max(MAX_SCORE, 'Score is unrealistically high'),
    maxScore: z.number().min(1, 'Max score must be at least 1').max(MAX_SCORE, 'Max score is unrealistically high').optional(),
    remarks: z.string().max(500).optional(),
  })
  .refine((r) => r.maxScore === undefined || r.score <= r.maxScore, {
    message: 'Score cannot exceed the maximum score',
    path: ['score'],
  });

export type BulkGradeInput = z.infer<typeof bulkGradeSchema>;
export type GradeQueryInput = z.infer<typeof gradeQuerySchema>;
export type UpdateGradeInput = z.infer<typeof updateGradeSchema>;
