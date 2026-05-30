import { z } from 'zod';

export type ValidationErrors = Record<string, string[]>;

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: ValidationErrors };

export function validateSchema<T>(
  schema: z.ZodType<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: ValidationErrors = {};

  for (const issue of result.error.issues) {
    const path = issue.path.join('.') || '_root';
    if (!errors[path]) {
      errors[path] = [];
    }
    errors[path].push(issue.message);
  }

  return { success: false, errors };
}
