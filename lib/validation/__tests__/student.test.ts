import { describe, it, expect } from 'vitest';
import { createStudentSchema, updateStudentSchema, studentQuerySchema } from '@/lib/validation/student';

const validStudent = {
  firstName: 'John',
  lastName: 'Doe',
  dateOfBirth: '2010-05-15',
  gender: 'MALE' as const,
  level: 'PRIMARY' as const,
  classId: '507f1f77bcf86cd799439011',
  enrollmentDate: '2025-09-01',
  guardians: [
    { name: 'Jane Doe', relationship: 'Mother', phone: '+2348012345678', email: 'jane@example.com' },
  ],
};

describe('createStudentSchema', () => {
  it('accepts valid student data', () => {
    const result = createStudentSchema.safeParse(validStudent);
    expect(result.success).toBe(true);
  });

  it('rejects missing firstName', () => {
    const result = createStudentSchema.safeParse({ ...validStudent, firstName: '' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid gender', () => {
    const result = createStudentSchema.safeParse({ ...validStudent, gender: 'INVALID' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid level', () => {
    const result = createStudentSchema.safeParse({ ...validStudent, level: 'TERTIARY' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid classId format', () => {
    const result = createStudentSchema.safeParse({ ...validStudent, classId: 'not-an-objectid' });
    expect(result.success).toBe(false);
  });

  it('defaults guardians to empty array', () => {
    const { guardians: _guardians, ...withoutGuardians } = validStudent;
    void _guardians;
    const result = createStudentSchema.safeParse(withoutGuardians);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.guardians).toEqual([]);
    }
  });
});

describe('updateStudentSchema', () => {
  it('accepts partial update', () => {
    const result = updateStudentSchema.safeParse({ firstName: 'Jane' });
    expect(result.success).toBe(true);
  });

  it('accepts empty object', () => {
    const result = updateStudentSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('rejects invalid status', () => {
    const result = updateStudentSchema.safeParse({ status: 'UNKNOWN' });
    expect(result.success).toBe(false);
  });
});

describe('studentQuerySchema', () => {
  it('defaults page and limit', () => {
    const result = studentQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
    }
  });

  it('coerces string page to number', () => {
    const result = studentQuerySchema.safeParse({ page: '3' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
    }
  });

  it('rejects negative page', () => {
    const result = studentQuerySchema.safeParse({ page: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 500', () => {
    const result = studentQuerySchema.safeParse({ limit: '600' });
    expect(result.success).toBe(false);
  });
});
