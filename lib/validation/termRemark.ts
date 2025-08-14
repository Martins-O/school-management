import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

export const termRemarkSchema = z.object({
  studentId: z.string().regex(objectIdRegex, 'Invalid student ID'),
  classId: z.string().regex(objectIdRegex, 'Invalid class ID'),
  term: z.string().min(1, 'Term is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
  remarks: z.string().max(1000).optional().default(''),
});

export const bulkTermRemarkSchema = z.object({
  classId: z.string().regex(objectIdRegex, 'Invalid class ID'),
  term: z.string().min(1, 'Term is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
  remarks: z.array(
    z.object({
      studentId: z.string().regex(objectIdRegex, 'Invalid student ID'),
      remarks: z.string().max(1000).optional().default(''),
    })
  ).min(1, 'At least one remark is required'),
});

export type TermRemarkInput = z.infer<typeof termRemarkSchema>;
export type BulkTermRemarkInput = z.infer<typeof bulkTermRemarkSchema>;
