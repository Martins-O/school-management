import { z } from 'zod';

export const createSubjectSchema = z.object({
  name: z.string().min(1, 'Subject name is required').max(200),
  code: z.string().min(1, 'Subject code is required').max(20),
  level: z.enum(['PRIMARY', 'SECONDARY']),
});

export const updateSubjectSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  code: z.string().min(1).max(20).optional(),
  level: z.enum(['PRIMARY', 'SECONDARY']).optional(),
  isActive: z.boolean().optional(),
});

export const subjectQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
  level: z.enum(['PRIMARY', 'SECONDARY']).optional(),
});

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;
