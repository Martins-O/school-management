import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

export const analyticsQuerySchema = z.object({
  academicYear: z.string().optional(),
  term: z.string().optional(),
  classId: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  subjectId: z.string().regex(objectIdRegex, 'Invalid subject ID').optional(),
});

export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>;
