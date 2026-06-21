import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

export const createFeeStructureSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0'),
  applicableTo: z.enum(['ALL', 'CLASS']),
  classId: z.string().regex(objectIdRegex).optional().nullable(),
  term: z.string().min(1, 'Term is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
}).superRefine((data, ctx) => {
  if (data.applicableTo === 'CLASS' && !data.classId) {
    ctx.addIssue({ code: 'custom', path: ['classId'], message: 'Class ID is required when applicableTo is CLASS' });
  }
});

export const updateFeeStructureSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  amount: z.coerce.number().min(0.01).optional(),
  applicableTo: z.enum(['ALL', 'CLASS']).optional(),
  classId: z.string().regex(objectIdRegex).optional().nullable(),
  term: z.string().optional(),
  academicYear: z.string().optional(),
  isActive: z.boolean().optional(),
}).superRefine((data, ctx) => {
  if (data.applicableTo === 'CLASS' && !data.classId) {
    ctx.addIssue({ code: 'custom', path: ['classId'], message: 'Class ID is required when applicableTo is CLASS' });
  }
});

export const feeStructureQuerySchema = z.object({
  term: z.string().optional(),
  academicYear: z.string().optional(),
  applicableTo: z.enum(['ALL', 'CLASS']).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
});

export type CreateFeeStructureInput = z.infer<typeof createFeeStructureSchema>;
export type UpdateFeeStructureInput = z.infer<typeof updateFeeStructureSchema>;
