import { describe, it, expect } from 'vitest';
import {
  bulkAttendanceSchema,
  attendanceQuerySchema,
  updateAttendanceSchema,
} from '@/lib/validation/attendance';

const validRecord = {
  studentId: '507f1f77bcf86cd799439011',
  status: 'PRESENT' as const,
};

const validBulkAttendance = {
  classId: '507f1f77bcf86cd799439011',
  date: '2025-09-15',
  records: [validRecord],
};

describe('bulkAttendanceSchema', () => {
  it('accepts valid bulk attendance data', () => {
    const result = bulkAttendanceSchema.safeParse(validBulkAttendance);
    expect(result.success).toBe(true);
  });

  it('accepts multiple records', () => {
    const result = bulkAttendanceSchema.safeParse({
      ...validBulkAttendance,
      records: [
        validRecord,
        { studentId: '507f1f77bcf86cd799439012', status: 'ABSENT' as const },
      ],
    });
    expect(result.success).toBe(true);
  });

  it('accepts record with optional note', () => {
    const result = bulkAttendanceSchema.safeParse({
      ...validBulkAttendance,
      records: [{ ...validRecord, note: 'Sick leave' }],
    });
    expect(result.success).toBe(true);
  });

  it('rejects missing classId', () => {
    const result = bulkAttendanceSchema.safeParse({ ...validBulkAttendance, classId: '' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid classId format', () => {
    const result = bulkAttendanceSchema.safeParse({ ...validBulkAttendance, classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects missing date', () => {
    const result = bulkAttendanceSchema.safeParse({ ...validBulkAttendance, date: '' });
    expect(result.success).toBe(false);
  });

  it('rejects empty records array', () => {
    const result = bulkAttendanceSchema.safeParse({ ...validBulkAttendance, records: [] });
    expect(result.success).toBe(false);
  });

  it('rejects invalid studentId in record', () => {
    const result = bulkAttendanceSchema.safeParse({
      ...validBulkAttendance,
      records: [{ studentId: 'bad', status: 'PRESENT' as const }],
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid status in record', () => {
    const result = bulkAttendanceSchema.safeParse({
      ...validBulkAttendance,
      records: [{ ...validRecord, status: 'UNKNOWN' }],
    });
    expect(result.success).toBe(false);
  });

  it('rejects note exceeding 500 characters', () => {
    const result = bulkAttendanceSchema.safeParse({
      ...validBulkAttendance,
      records: [{ ...validRecord, note: 'x'.repeat(501) }],
    });
    expect(result.success).toBe(false);
  });
});

describe('attendanceQuerySchema', () => {
  it('defaults page, limit, and report', () => {
    const result = attendanceQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
      expect(result.data.report).toBe(false);
    }
  });

  it('coerces string page to number', () => {
    const result = attendanceQuerySchema.safeParse({ page: '2' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(2);
    }
  });

  it('rejects negative page', () => {
    const result = attendanceQuerySchema.safeParse({ page: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 500', () => {
    const result = attendanceQuerySchema.safeParse({ limit: '600' });
    expect(result.success).toBe(false);
  });

  it('transforms report string to boolean true', () => {
    const result = attendanceQuerySchema.safeParse({ report: 'true' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.report).toBe(true);
    }
  });

  it('transforms report string to boolean false', () => {
    const result = attendanceQuerySchema.safeParse({ report: 'false' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.report).toBe(false);
    }
  });

  it('accepts classId filter', () => {
    const result = attendanceQuerySchema.safeParse({ classId: '507f1f77bcf86cd799439011' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid classId filter', () => {
    const result = attendanceQuerySchema.safeParse({ classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('accepts studentId filter', () => {
    const result = attendanceQuerySchema.safeParse({ studentId: '507f1f77bcf86cd799439011' });
    expect(result.success).toBe(true);
  });

  it('accepts date range filters', () => {
    const result = attendanceQuerySchema.safeParse({
      dateFrom: '2025-09-01',
      dateTo: '2025-09-30',
    });
    expect(result.success).toBe(true);
  });
});

describe('updateAttendanceSchema', () => {
  it('accepts valid status update', () => {
    const result = updateAttendanceSchema.safeParse({ status: 'LATE' as const });
    expect(result.success).toBe(true);
  });

  it('accepts status with note', () => {
    const result = updateAttendanceSchema.safeParse({ status: 'EXCUSED' as const, note: 'Doctor appointment' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid status', () => {
    const result = updateAttendanceSchema.safeParse({ status: 'MISSING' });
    expect(result.success).toBe(false);
  });

  it('rejects note exceeding 500 characters', () => {
    const result = updateAttendanceSchema.safeParse({
      status: 'ABSENT' as const,
      note: 'x'.repeat(501),
    });
    expect(result.success).toBe(false);
  });
});
