import { describe, it, expect } from 'vitest';
import {
  createClassSchema,
  updateClassSchema,
  classQuerySchema,
} from '@/lib/validation/class';

const validClassData = {
  name: 'Year 7A',
  level: 'PRIMARY' as const,
  academicYear: '2025/2026',
  teacherId: '507f1f77bcf86cd799439011',
};

describe('createClassSchema', () => {
  it('accepts valid class data', () => {
    const result = createClassSchema.safeParse(validClassData);
    expect(result.success).toBe(true);
  });

  it('accepts class data without teacherId', () => {
    const { teacherId: _teacherId, ...rest } = validClassData;
    void _teacherId;
    const result = createClassSchema.safeParse(rest);
    expect(result.success).toBe(true);
  });

  it('accepts null teacherId', () => {
    const result = createClassSchema.safeParse({ ...validClassData, teacherId: null });
    expect(result.success).toBe(true);
  });

  it('rejects missing name', () => {
    const result = createClassSchema.safeParse({ ...validClassData, name: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing academicYear', () => {
    const result = createClassSchema.safeParse({ ...validClassData, academicYear: '' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid level', () => {
    const result = createClassSchema.safeParse({ ...validClassData, level: 'TERTIARY' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid teacherId format', () => {
    const result = createClassSchema.safeParse({ ...validClassData, teacherId: 'not-valid' });
    expect(result.success).toBe(false);
  });
});

describe('updateClassSchema', () => {
  it('accepts partial update', () => {
    const result = updateClassSchema.safeParse({ name: 'Year 7B' });
    expect(result.success).toBe(true);
  });

  it('accepts empty object', () => {
    const result = updateClassSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('rejects invalid level', () => {
    const result = updateClassSchema.safeParse({ level: 'UNIVERSITY' });
    expect(result.success).toBe(false);
  });

  it('accepts null teacherId to clear assignment', () => {
    const result = updateClassSchema.safeParse({ teacherId: null });
    expect(result.success).toBe(true);
  });

  it('rejects invalid teacherId format', () => {
    const result = updateClassSchema.safeParse({ teacherId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects empty name when updating name', () => {
    const result = updateClassSchema.safeParse({ name: '' });
    expect(result.success).toBe(false);
  });
});

describe('classQuerySchema', () => {
  it('defaults page and limit', () => {
    const result = classQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
    }
  });

  it('coerces string page to number', () => {
    const result = classQuerySchema.safeParse({ page: '2' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(2);
    }
  });

  it('rejects negative page', () => {
    const result = classQuerySchema.safeParse({ page: '-5' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 200', () => {
    const result = classQuerySchema.safeParse({ limit: '300' });
    expect(result.success).toBe(false);
  });

  it('accepts valid level filter', () => {
    const result = classQuerySchema.safeParse({ level: 'SECONDARY' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid level filter', () => {
    const result = classQuerySchema.safeParse({ level: 'NURSERY' });
    expect(result.success).toBe(false);
  });

  it('accepts academicYear filter', () => {
    const result = classQuerySchema.safeParse({ academicYear: '2025/2026' });
    expect(result.success).toBe(true);
  });
});
