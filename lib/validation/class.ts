import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

export const createClassSchema = z.object({
  name: z.string().min(1, 'Class name is required').max(100),
  level: z.enum(['PRIMARY', 'SECONDARY']),
  academicYear: z.string().min(1, 'Academic year is required').max(20),
  teacherId: z.string().regex(objectIdRegex, 'Invalid teacher ID').optional().nullable(),
});

export const updateClassSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  level: z.enum(['PRIMARY', 'SECONDARY']).optional(),
  academicYear: z.string().min(1).max(20).optional(),
  teacherId: z.string().regex(objectIdRegex, 'Invalid teacher ID').optional().nullable(),
});

export const classQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  level: z.enum(['PRIMARY', 'SECONDARY']).optional(),
  academicYear: z.string().optional(),
});

export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
export type ClassQueryInput = z.infer<typeof classQuerySchema>;
