import { z } from 'zod';

const objectIdRegex = /^[a-f0-9]{24}$/i;

export const createTimetableSchema = z.object({
  classId: z.string().regex(objectIdRegex, 'Invalid class ID'),
  subjectId: z.string().regex(objectIdRegex, 'Invalid subject ID'),
  teacherId: z.string().regex(objectIdRegex, 'Invalid teacher ID').optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  term: z.string().min(1, 'Term is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
});

export const updateTimetableSchema = z.object({
  classId: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  subjectId: z.string().regex(objectIdRegex, 'Invalid subject ID').optional(),
  teacherId: z.string().regex(objectIdRegex, 'Invalid teacher ID').optional().nullable(),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  term: z.string().optional(),
  academicYear: z.string().optional(),
});

export const timetableQuerySchema = z.object({
  classId: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  teacherId: z.string().regex(objectIdRegex, 'Invalid teacher ID').optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
});

export type CreateTimetableInput = z.infer<typeof createTimetableSchema>;
export type UpdateTimetableInput = z.infer<typeof updateTimetableSchema>;
