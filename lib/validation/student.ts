import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

const guardianSchema = z.object({
  name: z.string().min(1, 'Guardian name is required').max(200),
  relationship: z.string().min(1, 'Relationship is required').max(100),
  phone: z.string().min(1, 'Phone is required').max(50),
  email: z.string().email('Invalid email').max(200),
});

export const createStudentSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  level: z.enum(['PRIMARY', 'SECONDARY']),
  classId: z.string().regex(objectIdRegex, 'Invalid class ID'),
  enrollmentDate: z.string().min(1, 'Enrollment date is required'),
  guardians: z.array(guardianSchema).optional().default([]),
});

export const updateStudentSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  level: z.enum(['PRIMARY', 'SECONDARY']).optional(),
  classId: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  enrollmentDate: z.string().optional(),
  guardians: z.array(guardianSchema).optional(),
  status: z.enum(['ACTIVE', 'WITHDRAWN', 'GRADUATED']).optional(),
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
