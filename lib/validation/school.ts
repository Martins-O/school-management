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

export const updateSchoolProfileSchema = z.object({
  name: z.string().min(1, 'School name is required').optional(),
  address: z.string().min(1, 'Address is required').optional(),
  contactEmail: z.string().email('Valid email is required').optional(),
});

export const updateAcademicYearSchema = z.object({
  currentYear: z.string().min(1, 'Academic year is required'),
  terms: z.array(termSchema).min(1, 'At least one term is required'),
});

export const updateGradingConfigSchema = z.object({
  mode: z.enum(['PERCENTAGE', 'LETTER']),
  boundaries: z.array(gradeBoundarySchema).optional(),
});

export const deactivateSchoolSchema = z.object({
  isActive: z.literal(false),
});

export type UpdateSchoolProfileInput = z.infer<typeof updateSchoolProfileSchema>;
export type UpdateAcademicYearInput = z.infer<typeof updateAcademicYearSchema>;
export type UpdateGradingConfigInput = z.infer<typeof updateGradingConfigSchema>;
