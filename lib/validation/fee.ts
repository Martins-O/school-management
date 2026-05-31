import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

export const feeQuerySchema = z.object({
  studentId: z.string().regex(objectIdRegex).optional(),
  status: z.enum(['UNPAID', 'PARTIAL', 'PAID']).optional(),
  term: z.string().optional(),
  academicYear: z.string().optional(),
  classId: z.string().regex(objectIdRegex).optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const generateFeesSchema = z.object({
  classId: z.string().regex(objectIdRegex).optional(),
  all: z.boolean().optional().default(false),
  feeStructureIds: z.array(z.string().regex(objectIdRegex)).optional(),
  term: z.string().min(1, 'Term is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
  dueDate: z.string().optional(),
});

export const paymentSchema = z.object({
  amount: z.coerce.number().min(0.01, 'Payment amount must be greater than 0'),
  paidAt: z.string().min(1, 'Payment date is required'),
});

export const outstandingQuerySchema = z.object({
  classId: z.string().regex(objectIdRegex).optional(),
  term: z.string().optional(),
  academicYear: z.string().optional(),
  sortBy: z.enum(['amount', 'name']).optional().default('amount'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type FeeQueryInput = z.infer<typeof feeQuerySchema>;
export type GenerateFeesInput = z.infer<typeof generateFeesSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type OutstandingQueryInput = z.infer<typeof outstandingQuerySchema>;
