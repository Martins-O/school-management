import { describe, it, expect } from 'vitest';
import {
  createStaffSchema,
  updateStaffSchema,
  staffQuerySchema,
} from '@/lib/validation/staff';

const validStaff = {
  firstName: 'Jane',
  lastName: 'Smith',
  email: 'jane.smith@school.com',
  role: 'TEACHER' as const,
};

describe('createStaffSchema', () => {
  it('accepts valid staff data with defaults', () => {
    const result = createStaffSchema.safeParse(validStaff);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.assignedClassIds).toEqual([]);
      expect(result.data.assignedSubjectIds).toEqual([]);
    }
  });

  it('accepts valid staff data with arrays', () => {
    const data = {
      ...validStaff,
      assignedClassIds: ['507f1f77bcf86cd799439011'],
      assignedSubjectIds: ['507f1f77bcf86cd799439012'],
    };
    const result = createStaffSchema.safeParse(data);
    expect(result.success).toBe(true);
  });

  it('rejects missing firstName', () => {
    const result = createStaffSchema.safeParse({ ...validStaff, firstName: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing lastName', () => {
    const result = createStaffSchema.safeParse({ ...validStaff, lastName: '' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email', () => {
    const result = createStaffSchema.safeParse({ ...validStaff, email: 'not-an-email' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid role', () => {
    const result = createStaffSchema.safeParse({ ...validStaff, role: 'PRINCIPAL' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid classId format in assignedClassIds', () => {
    const result = createStaffSchema.safeParse({
      ...validStaff,
      assignedClassIds: ['bad-id'],
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid subjectId format in assignedSubjectIds', () => {
    const result = createStaffSchema.safeParse({
      ...validStaff,
      assignedSubjectIds: ['bad-id'],
    });
    expect(result.success).toBe(false);
  });

  it('defaults assignedClassIds to empty array', () => {
    const { assignedClassIds, ...rest } = validStaff;
    const result = createStaffSchema.safeParse(rest);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.assignedClassIds).toEqual([]);
    }
  });
});

describe('updateStaffSchema', () => {
  it('accepts partial update with single field', () => {
    const result = updateStaffSchema.safeParse({ firstName: 'John' });
    expect(result.success).toBe(true);
  });

  it('accepts empty object', () => {
    const result = updateStaffSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('rejects invalid role', () => {
    const result = updateStaffSchema.safeParse({ role: 'SUBSTITUTE' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email', () => {
    const result = updateStaffSchema.safeParse({ email: 'bad' });
    expect(result.success).toBe(false);
  });

  it('accepts updating assigned arrays', () => {
    const result = updateStaffSchema.safeParse({
      assignedClassIds: ['507f1f77bcf86cd799439011'],
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid objectId in assignedClassIds', () => {
    const result = updateStaffSchema.safeParse({
      assignedClassIds: ['invalid'],
    });
    expect(result.success).toBe(false);
  });
});

describe('staffQuerySchema', () => {
  it('defaults page and limit', () => {
    const result = staffQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
    }
  });

  it('coerces string page to number', () => {
    const result = staffQuerySchema.safeParse({ page: '3' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
    }
  });

  it('rejects negative page', () => {
    const result = staffQuerySchema.safeParse({ page: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 100', () => {
    const result = staffQuerySchema.safeParse({ limit: '200' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid role filter', () => {
    const result = staffQuerySchema.safeParse({ role: 'INVALID' });
    expect(result.success).toBe(false);
  });

  it('transforms isActive string to boolean', () => {
    const result = staffQuerySchema.safeParse({ isActive: 'true' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isActive).toBe(true);
    }
  });

  it('transforms isActive false string to boolean', () => {
    const result = staffQuerySchema.safeParse({ isActive: 'false' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isActive).toBe(false);
    }
  });

  it('allows optional search', () => {
    const result = staffQuerySchema.safeParse({ search: 'john' });
    expect(result.success).toBe(true);
  });
});
