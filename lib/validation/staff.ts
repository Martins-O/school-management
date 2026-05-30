import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

export const createStaffSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Invalid email address'),
  role: z.enum(['ADMIN', 'TEACHER']),
  assignedClassIds: z
    .array(z.string().regex(objectIdRegex, 'Invalid class ID'))
    .optional()
    .default([]),
  assignedSubjectIds: z
    .array(z.string().regex(objectIdRegex, 'Invalid subject ID'))
    .optional()
    .default([]),
});

export const updateStaffSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email('Invalid email address').optional(),
  role: z.enum(['ADMIN', 'TEACHER']).optional(),
  assignedClassIds: z
    .array(z.string().regex(objectIdRegex, 'Invalid class ID'))
    .optional(),
  assignedSubjectIds: z
    .array(z.string().regex(objectIdRegex, 'Invalid subject ID'))
    .optional(),
});

export const staffQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  search: z.string().optional(),
  role: z.enum(['ADMIN', 'TEACHER']).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
export type StaffQueryInput = z.infer<typeof staffQuerySchema>;
