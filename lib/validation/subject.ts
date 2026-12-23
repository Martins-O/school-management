import { z } from 'zod';

const subjectLevelSchema = z.enum(['PRIMARY', 'SECONDARY', 'BOTH'], {
  message: 'Target stream must be PRIMARY, SECONDARY or BOTH',
});

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(200, 'Subject name must be 200 characters or fewer'),
  code: z
    .string()
    .trim()
    .min(1, 'Catalog code is required')
    .max(20, 'Catalog code must be 20 characters or fewer')
    .regex(/^[A-Za-z0-9-]+$/, 'Catalog code can only use letters, numbers and hyphens'),
  level: subjectLevelSchema,
});

export const updateSubjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(200).optional(),
  code: z
    .string()
    .trim()
    .min(1, 'Catalog code is required')
    .max(20)
    .regex(/^[A-Za-z0-9-]+$/, 'Catalog code can only use letters, numbers and hyphens')
    .optional(),
  level: subjectLevelSchema.optional(),
  isActive: z.boolean().optional(),
});

export const subjectQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(200).optional().default(50),
  level: z.enum(['PRIMARY', 'SECONDARY', 'BOTH']).optional(),
});

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;
