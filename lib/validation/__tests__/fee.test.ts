import { describe, it, expect } from 'vitest';
import {
  feeQuerySchema,
  generateFeesSchema,
  paymentSchema,
  outstandingQuerySchema,
} from '@/lib/validation/fee';

describe('feeQuerySchema', () => {
  it('defaults page and limit', () => {
    const result = feeQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
    }
  });

  it('coerces string page to number', () => {
    const result = feeQuerySchema.safeParse({ page: '3' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
    }
  });

  it('rejects negative page', () => {
    const result = feeQuerySchema.safeParse({ page: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 100', () => {
    const result = feeQuerySchema.safeParse({ limit: '200' });
    expect(result.success).toBe(false);
  });

  it('accepts valid status filter', () => {
    const result = feeQuerySchema.safeParse({ status: 'PAID' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid status filter', () => {
    const result = feeQuerySchema.safeParse({ status: 'REFUNDED' });
    expect(result.success).toBe(false);
  });

  it('accepts studentId filter', () => {
    const result = feeQuerySchema.safeParse({ studentId: '507f1f77bcf86cd799439011' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid studentId filter', () => {
    const result = feeQuerySchema.safeParse({ studentId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('accepts classId filter', () => {
    const result = feeQuerySchema.safeParse({ classId: '507f1f77bcf86cd799439011' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid classId filter', () => {
    const result = feeQuerySchema.safeParse({ classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('accepts term and academicYear filters', () => {
    const result = feeQuerySchema.safeParse({ term: 'Term 1', academicYear: '2025/2026' });
    expect(result.success).toBe(true);
  });
});

describe('generateFeesSchema', () => {
  it('accepts valid generate fees input', () => {
    const result = generateFeesSchema.safeParse({
      term: 'Term 1',
      academicYear: '2025/2026',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.all).toBe(false);
    }
  });

  it('overrides default all to true', () => {
    const result = generateFeesSchema.safeParse({
      term: 'Term 1',
      academicYear: '2025/2026',
      all: true,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.all).toBe(true);
    }
  });

  it('accepts classId filter', () => {
    const result = generateFeesSchema.safeParse({
      term: 'Term 1',
      academicYear: '2025/2026',
      classId: '507f1f77bcf86cd799439011',
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid classId', () => {
    const result = generateFeesSchema.safeParse({
      term: 'Term 1',
      academicYear: '2025/2026',
      classId: 'bad',
    });
    expect(result.success).toBe(false);
  });

  it('accepts feeStructureIds', () => {
    const result = generateFeesSchema.safeParse({
      term: 'Term 1',
      academicYear: '2025/2026',
      feeStructureIds: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid feeStructureIds', () => {
    const result = generateFeesSchema.safeParse({
      term: 'Term 1',
      academicYear: '2025/2026',
      feeStructureIds: ['bad'],
    });
    expect(result.success).toBe(false);
  });

  it('accepts dueDate', () => {
    const result = generateFeesSchema.safeParse({
      term: 'Term 1',
      academicYear: '2025/2026',
      dueDate: '2025-10-01',
    });
    expect(result.success).toBe(true);
  });

  it('rejects missing term', () => {
    const result = generateFeesSchema.safeParse({ term: '', academicYear: '2025/2026' });
    expect(result.success).toBe(false);
  });

  it('rejects missing academicYear', () => {
    const result = generateFeesSchema.safeParse({ term: 'Term 1', academicYear: '' });
    expect(result.success).toBe(false);
  });
});

describe('paymentSchema', () => {
  it('accepts valid payment', () => {
    const result = paymentSchema.safeParse({ amount: 50000, paidAt: '2025-09-15' });
    expect(result.success).toBe(true);
  });

  it('coerces string amount to number', () => {
    const result = paymentSchema.safeParse({ amount: '25000', paidAt: '2025-09-15' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.amount).toBe(25000);
    }
  });

  it('rejects amount of 0', () => {
    const result = paymentSchema.safeParse({ amount: 0, paidAt: '2025-09-15' });
    expect(result.success).toBe(false);
  });

  it('rejects negative amount', () => {
    const result = paymentSchema.safeParse({ amount: -100, paidAt: '2025-09-15' });
    expect(result.success).toBe(false);
  });

  it('rejects missing paidAt', () => {
    const result = paymentSchema.safeParse({ amount: 50000, paidAt: '' });
    expect(result.success).toBe(false);
  });
});

describe('outstandingQuerySchema', () => {
  it('defaults page, limit, sortBy, and sortDir', () => {
    const result = outstandingQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
      expect(result.data.sortBy).toBe('amount');
      expect(result.data.sortDir).toBe('desc');
    }
  });

  it('coerces string page to number', () => {
    const result = outstandingQuerySchema.safeParse({ page: '2' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(2);
    }
  });

  it('rejects negative page', () => {
    const result = outstandingQuerySchema.safeParse({ page: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 100', () => {
    const result = outstandingQuerySchema.safeParse({ limit: '200' });
    expect(result.success).toBe(false);
  });

  it('accepts valid sortBy', () => {
    const result = outstandingQuerySchema.safeParse({ sortBy: 'name' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid sortBy', () => {
    const result = outstandingQuerySchema.safeParse({ sortBy: 'date' });
    expect(result.success).toBe(false);
  });

  it('accepts valid sortDir', () => {
    const result = outstandingQuerySchema.safeParse({ sortDir: 'asc' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid sortDir', () => {
    const result = outstandingQuerySchema.safeParse({ sortDir: 'sideways' });
    expect(result.success).toBe(false);
  });

  it('accepts classId filter', () => {
    const result = outstandingQuerySchema.safeParse({ classId: '507f1f77bcf86cd799439011' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid classId filter', () => {
    const result = outstandingQuerySchema.safeParse({ classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('accepts term and academicYear filters', () => {
    const result = outstandingQuerySchema.safeParse({ term: 'Term 1', academicYear: '2025/2026' });
    expect(result.success).toBe(true);
  });
});
