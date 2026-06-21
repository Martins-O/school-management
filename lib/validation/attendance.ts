import { z } from 'zod';
import { dateString } from './index';

const objectIdRegex = /^[a-f0-9]{24}$/i;

const attendanceRecordSchema = z.object({
  studentId: z.string().regex(objectIdRegex, 'Invalid student ID'),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  note: z.string().max(500).optional(),
});

export const bulkAttendanceSchema = z.object({
  classId: z.string().regex(objectIdRegex, 'Invalid class ID'),
  date: dateString,
  records: z.array(attendanceRecordSchema).min(1, 'At least one record is required'),
});

export const attendanceQuerySchema = z.object({
  classId: z.string().regex(objectIdRegex, 'Invalid class ID').optional(),
  studentId: z.string().regex(objectIdRegex, 'Invalid student ID').optional(),
  dateFrom: dateString.optional(),
  dateTo: dateString.optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(500).optional().default(20),
  report: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional()
    .default(false),
});

export const updateAttendanceSchema = z.object({
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  note: z.string().max(500).optional(),
});

export type BulkAttendanceInput = z.infer<typeof bulkAttendanceSchema>;
export type AttendanceQueryInput = z.infer<typeof attendanceQuerySchema>;
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;
