import { z } from 'zod';

const mongoIdRegex = /^[0-9a-fA-F]{24}$/;

export const mongoIdSchema = z.string().regex(mongoIdRegex, 'Invalid ObjectId format');

export const emailSchema = z.string().email('Invalid email address').max(255);

export const nameSchema = z.string().min(1, 'Name is required').max(100).trim();

export const phoneSchema = z.string().min(1).max(20).optional();

export const dateSchema = z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date');

export const academicYearSchema = z.string().regex(/^\d{4}\/\d{4}$/, 'Format: YYYY/YYYY');

export const termSchema = z.string().min(1).max(50);

export function validateAndSanitize<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: true;
  data: T;
} | {
  success: false;
  errors: string[];
} {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors = result.error.errors.map((e) => {
    const path = e.path.join('.');
    return path ? `${path}: ${e.message}` : e.message;
  });

  return { success: false, errors };
}

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
});

export const idParamSchema = z.object({
  id: mongoIdSchema,
});
