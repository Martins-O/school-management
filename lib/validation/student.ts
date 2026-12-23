import { z } from 'zod';
import { dateString } from './index';

const objectIdRegex = /^[a-f0-9]{24}$/i;

// Guardian email is optional. An empty string is accepted; any other value
// must be a valid email address.
const guardianEmailSchema = z
  .string()
  .trim()
  .max(200, 'Guardian email must be 200 characters or fewer')
  .refine(
    (value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    'Enter a valid guardian email address, or leave the field empty'
  )
  .optional()
  .default('');

const guardianSchema = z.object({
  name: z.string().trim().min(1, 'Guardian name is required').max(200, 'Guardian name must be 200 characters or fewer'),
  relationship: z.string().trim().min(1, 'Relationship is required').max(100, 'Relationship must be 100 characters or fewer'),
  phone: z.string().trim().min(1, 'Phone is required').max(50, 'Phone must be 50 characters or fewer'),
  email: guardianEmailSchema,
});

export const createStudentSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100, 'First name must be 100 characters or fewer'),
  lastName: z.string().trim().min(1, 'Last name is required').max(100, 'Last name must be 100 characters or fewer'),
  dateOfBirth: dateString,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], { message: 'Gender must be MALE, FEMALE or OTHER' }),
  level: z.enum(['PRIMARY', 'SECONDARY'], { message: 'Level must be PRIMARY or SECONDARY' }),
  classId: z.string().regex(objectIdRegex, 'Select a class'),
  enrollmentDate: dateString,
  guardians: z.array(guardianSchema).max(2, 'Add no more than 2 guardians').optional().default([]),
});

export const updateStudentSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100).optional(),
  lastName: z.string().trim().min(1, 'Last name is required').max(100).optional(),
  dateOfBirth: dateString.optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], { message: 'Gender must be MALE, FEMALE or OTHER' }).optional(),
  level: z.enum(['PRIMARY', 'SECONDARY'], { message: 'Level must be PRIMARY or SECONDARY' }).optional(),
  classId: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  enrollmentDate: dateString.optional(),
  guardians: z.array(guardianSchema).max(2, 'Add no more than 2 guardians').optional(),
  status: z.enum(['ACTIVE', 'WITHDRAWN', 'GRADUATED'], { message: 'Status must be ACTIVE, WITHDRAWN or GRADUATED' }).optional(),
});

export const studentQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(500).optional().default(20),
  search: z.string().optional(),
  classId: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  level: z.enum(['PRIMARY', 'SECONDARY']).optional(),
  status: z.enum(['ACTIVE', 'WITHDRAWN', 'GRADUATED']).optional(),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
export type StudentQueryInput = z.infer<typeof studentQuerySchema>;
