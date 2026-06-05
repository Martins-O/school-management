import { describe, it, expect } from 'vitest';
import {
  createFeeStructureSchema,
  updateFeeStructureSchema,
  feeStructureQuerySchema,
} from '@/lib/validation/feeStructure';

const validFeeStructure = {
  name: 'Tuition Fee',
  amount: 50000,
  applicableTo: 'ALL' as const,
  term: 'Term 1',
  academicYear: '2025/2026',
};

describe('createFeeStructureSchema', () => {
  it('accepts valid fee structure data', () => {
    const result = createFeeStructureSchema.safeParse(validFeeStructure);
    expect(result.success).toBe(true);
  });

  it('accepts classId when applicableTo is CLASS', () => {
    const result = createFeeStructureSchema.safeParse({
      ...validFeeStructure,
      applicableTo: 'CLASS' as const,
      classId: '507f1f77bcf86cd799439011',
    });
    expect(result.success).toBe(true);
  });

  it('accepts null classId', () => {
    const result = createFeeStructureSchema.safeParse({
      ...validFeeStructure,
      classId: null,
    });
    expect(result.success).toBe(true);
  });

  it('coerces string amount to number', () => {
    const result = createFeeStructureSchema.safeParse({ ...validFeeStructure, amount: '75000' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.amount).toBe(75000);
    }
  });

  it('rejects missing name', () => {
    const result = createFeeStructureSchema.safeParse({ ...validFeeStructure, name: '' });
    expect(result.success).toBe(false);
  });

  it('rejects name exceeding 200 characters', () => {
    const result = createFeeStructureSchema.safeParse({ ...validFeeStructure, name: 'x'.repeat(201) });
    expect(result.success).toBe(false);
  });

  it('rejects amount of 0', () => {
    const result = createFeeStructureSchema.safeParse({ ...validFeeStructure, amount: 0 });
    expect(result.success).toBe(false);
  });

  it('rejects negative amount', () => {
    const result = createFeeStructureSchema.safeParse({ ...validFeeStructure, amount: -100 });
    expect(result.success).toBe(false);
  });

  it('rejects invalid applicableTo', () => {
    const result = createFeeStructureSchema.safeParse({ ...validFeeStructure, applicableTo: 'GRADE' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid classId format', () => {
    const result = createFeeStructureSchema.safeParse({
      ...validFeeStructure,
      applicableTo: 'CLASS' as const,
      classId: 'bad',
    });
    expect(result.success).toBe(false);
  });

  it('rejects missing term', () => {
    const result = createFeeStructureSchema.safeParse({ ...validFeeStructure, term: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing academicYear', () => {
    const result = createFeeStructureSchema.safeParse({ ...validFeeStructure, academicYear: '' });
    expect(result.success).toBe(false);
  });
});

describe('updateFeeStructureSchema', () => {
  it('accepts partial update', () => {
    const result = updateFeeStructureSchema.safeParse({ name: 'Sports Fee' });
    expect(result.success).toBe(true);
  });

  it('accepts empty object', () => {
    const result = updateFeeStructureSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('coerces string amount to number', () => {
    const result = updateFeeStructureSchema.safeParse({ amount: '30000' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.amount).toBe(30000);
    }
  });

  it('rejects amount of 0', () => {
    const result = updateFeeStructureSchema.safeParse({ amount: 0 });
    expect(result.success).toBe(false);
  });

  it('rejects negative amount', () => {
    const result = updateFeeStructureSchema.safeParse({ amount: -50 });
    expect(result.success).toBe(false);
  });

  it('rejects invalid applicableTo', () => {
    const result = updateFeeStructureSchema.safeParse({ applicableTo: 'ROOM' });
    expect(result.success).toBe(false);
  });

  it('accepts null classId', () => {
    const result = updateFeeStructureSchema.safeParse({ classId: null });
    expect(result.success).toBe(true);
  });

  it('rejects invalid classId format', () => {
    const result = updateFeeStructureSchema.safeParse({ classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('accepts isActive boolean', () => {
    const result = updateFeeStructureSchema.safeParse({ isActive: false });
    expect(result.success).toBe(true);
  });

  it('rejects empty name when updating name', () => {
    const result = updateFeeStructureSchema.safeParse({ name: '' });
    expect(result.success).toBe(false);
  });
});

describe('feeStructureQuerySchema', () => {
  it('defaults page and limit', () => {
    const result = feeStructureQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(50);
    }
  });

  it('coerces string page to number', () => {
    const result = feeStructureQuerySchema.safeParse({ page: '2' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(2);
    }
  });

  it('rejects negative page', () => {
    const result = feeStructureQuerySchema.safeParse({ page: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 100', () => {
    const result = feeStructureQuerySchema.safeParse({ limit: '200' });
    expect(result.success).toBe(false);
  });

  it('accepts term filter', () => {
    const result = feeStructureQuerySchema.safeParse({ term: 'Term 1' });
    expect(result.success).toBe(true);
  });

  it('accepts academicYear filter', () => {
    const result = feeStructureQuerySchema.safeParse({ academicYear: '2025/2026' });
    expect(result.success).toBe(true);
  });

  it('accepts applicableTo filter', () => {
    const result = feeStructureQuerySchema.safeParse({ applicableTo: 'CLASS' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid applicableTo filter', () => {
    const result = feeStructureQuerySchema.safeParse({ applicableTo: 'DEPARTMENT' });
    expect(result.success).toBe(false);
  });
});
