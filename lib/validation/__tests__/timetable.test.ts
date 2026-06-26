import { describe, it, expect } from 'vitest';
import {
  createTimetableSchema,
  updateTimetableSchema,
  timetableQuerySchema,
} from '@/lib/validation/timetable';

const validTimetable = {
  classId: '507f1f77bcf86cd799439011',
  subjectId: '507f1f77bcf86cd799439012',
  teacherId: '507f1f77bcf86cd799439013',
  dayOfWeek: 1,
  startTime: '08:00',
  endTime: '09:00',
  term: 'Term 1',
  academicYear: '2025/2026',
};

describe('createTimetableSchema', () => {
  it('accepts valid timetable data', () => {
    const result = createTimetableSchema.safeParse(validTimetable);
    expect(result.success).toBe(true);
  });

  it('accepts valid timetable without teacherId', () => {
    const { teacherId: _unused, ...rest } = validTimetable;
    void _unused;
    const result = createTimetableSchema.safeParse(rest);
    expect(result.success).toBe(true);
  });

  it('coerces string dayOfWeek to number', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, dayOfWeek: '3' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.dayOfWeek).toBe(3);
    }
  });

  it('rejects missing classId', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, classId: '' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid classId format', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid subjectId format', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, subjectId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid teacherId format', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, teacherId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects dayOfWeek below 0', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, dayOfWeek: -1 });
    expect(result.success).toBe(false);
  });

  it('rejects dayOfWeek above 6', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, dayOfWeek: 7 });
    expect(result.success).toBe(false);
  });

  it('accepts boundary dayOfWeek 0', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, dayOfWeek: 0 });
    expect(result.success).toBe(true);
  });

  it('accepts boundary dayOfWeek 6', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, dayOfWeek: 6 });
    expect(result.success).toBe(true);
  });

  it('rejects missing startTime', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, startTime: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing endTime', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, endTime: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing term', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, term: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing academicYear', () => {
    const result = createTimetableSchema.safeParse({ ...validTimetable, academicYear: '' });
    expect(result.success).toBe(false);
  });
});

describe('updateTimetableSchema', () => {
  it('accepts partial update', () => {
    const result = updateTimetableSchema.safeParse({ startTime: '09:00' });
    expect(result.success).toBe(true);
  });

  it('accepts empty object', () => {
    const result = updateTimetableSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('coerces string dayOfWeek to number', () => {
    const result = updateTimetableSchema.safeParse({ dayOfWeek: '5' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.dayOfWeek).toBe(5);
    }
  });

  it('rejects dayOfWeek below 0', () => {
    const result = updateTimetableSchema.safeParse({ dayOfWeek: -1 });
    expect(result.success).toBe(false);
  });

  it('rejects dayOfWeek above 6', () => {
    const result = updateTimetableSchema.safeParse({ dayOfWeek: 7 });
    expect(result.success).toBe(false);
  });

  it('rejects invalid classId format', () => {
    const result = updateTimetableSchema.safeParse({ classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid subjectId format', () => {
    const result = updateTimetableSchema.safeParse({ subjectId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('accepts null teacherId to clear assignment', () => {
    const result = updateTimetableSchema.safeParse({ teacherId: null });
    expect(result.success).toBe(true);
  });
});

describe('timetableQuerySchema', () => {
  it('accepts empty query', () => {
    const result = timetableQuerySchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('accepts classId filter', () => {
    const result = timetableQuerySchema.safeParse({ classId: '507f1f77bcf86cd799439011' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid classId filter', () => {
    const result = timetableQuerySchema.safeParse({ classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('accepts teacherId filter', () => {
    const result = timetableQuerySchema.safeParse({ teacherId: '507f1f77bcf86cd799439012' });
    expect(result.success).toBe(true);
  });

  it('coerces string dayOfWeek to number', () => {
    const result = timetableQuerySchema.safeParse({ dayOfWeek: '2' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.dayOfWeek).toBe(2);
    }
  });

  it('rejects dayOfWeek below 0', () => {
    const result = timetableQuerySchema.safeParse({ dayOfWeek: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects dayOfWeek above 6', () => {
    const result = timetableQuerySchema.safeParse({ dayOfWeek: '7' });
    expect(result.success).toBe(false);
  });
});
