import { z } from 'zod';

export const termSchema = z.object({
  name: z.string().min(1, 'Term name is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
});

export const gradeBoundarySchema = z.object({
  label: z.string().min(1, 'Grade label is required'),
  min: z.coerce.number().min(0, 'Min must be 0 or greater'),
  max: z.coerce.number().max(100, 'Max must be 100 or less'),
});

export const academicYearConfigSchema = z.object({
  currentYear: z.string().min(1, 'Academic year is required'),
  terms: z.array(termSchema).min(1, 'At least one term is required'),
});

export const gradingConfigSchema = z.object({
  mode: z.enum(['PERCENTAGE', 'LETTER']),
  boundaries: z.array(gradeBoundarySchema).optional(),
});

export const adminAccountSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const onboardingSchema = z.object({
  name: z.string().min(1, 'School name is required'),
  type: z.enum(['PRIMARY', 'SECONDARY', 'BOTH']),
  address: z.string().min(1, 'Address is required'),
  contactEmail: z.string().email('Valid email is required'),
  slug: z
    .string()
    .min(1, 'Subdomain is required')
    .regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, and hyphens allowed'),
  currency: z.string().min(1, 'Currency is required'),
  academicYearConfig: academicYearConfigSchema,
  gradingConfig: gradingConfigSchema,
  admin: adminAccountSchema,
});

export const slugCheckSchema = z.object({
  slug: z
    .string()
    .min(1, 'Slug is required')
    .regex(/^[a-z0-9-]+$/),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type SlugCheckInput = z.infer<typeof slugCheckSchema>;
