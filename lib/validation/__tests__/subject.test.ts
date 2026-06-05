import { describe, it, expect } from 'vitest';
import {
  createSubjectSchema,
  updateSubjectSchema,
  subjectQuerySchema,
} from '@/lib/validation/subject';

const validSubject = {
  name: 'Mathematics',
  code: 'MATH101',
  level: 'SECONDARY' as const,
};

describe('createSubjectSchema', () => {
  it('accepts valid subject data', () => {
    const result = createSubjectSchema.safeParse(validSubject);
    expect(result.success).toBe(true);
  });

  it('rejects missing name', () => {
    const result = createSubjectSchema.safeParse({ ...validSubject, name: '' });
    expect(result.success).toBe(false);
  });

  it('rejects name exceeding 200 characters', () => {
    const result = createSubjectSchema.safeParse({ ...validSubject, name: 'x'.repeat(201) });
    expect(result.success).toBe(false);
  });

  it('rejects missing code', () => {
    const result = createSubjectSchema.safeParse({ ...validSubject, code: '' });
    expect(result.success).toBe(false);
  });

  it('rejects code exceeding 20 characters', () => {
    const result = createSubjectSchema.safeParse({ ...validSubject, code: 'x'.repeat(21) });
    expect(result.success).toBe(false);
  });

  it('rejects invalid level', () => {
    const result = createSubjectSchema.safeParse({ ...validSubject, level: 'TERTIARY' });
    expect(result.success).toBe(false);
  });

  it('accepts PRIMARY level', () => {
    const result = createSubjectSchema.safeParse({ ...validSubject, level: 'PRIMARY' as const });
    expect(result.success).toBe(true);
  });
});

describe('updateSubjectSchema', () => {
  it('accepts partial update with single field', () => {
    const result = updateSubjectSchema.safeParse({ name: 'English' });
    expect(result.success).toBe(true);
  });

  it('accepts empty object', () => {
    const result = updateSubjectSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('rejects invalid level', () => {
    const result = updateSubjectSchema.safeParse({ level: 'NURSERY' });
    expect(result.success).toBe(false);
  });

  it('accepts isActive boolean', () => {
    const result = updateSubjectSchema.safeParse({ isActive: false });
    expect(result.success).toBe(true);
  });

  it('rejects empty code when updating code', () => {
    const result = updateSubjectSchema.safeParse({ code: '' });
    expect(result.success).toBe(false);
  });

  it('rejects code exceeding 20 characters', () => {
    const result = updateSubjectSchema.safeParse({ code: 'x'.repeat(21) });
    expect(result.success).toBe(false);
  });
});

describe('subjectQuerySchema', () => {
  it('defaults page and limit', () => {
    const result = subjectQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(50);
    }
  });

  it('coerces string page to number', () => {
    const result = subjectQuerySchema.safeParse({ page: '2' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(2);
    }
  });

  it('rejects negative page', () => {
    const result = subjectQuerySchema.safeParse({ page: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 100', () => {
    const result = subjectQuerySchema.safeParse({ limit: '200' });
    expect(result.success).toBe(false);
  });

  it('accepts valid level filter', () => {
    const result = subjectQuerySchema.safeParse({ level: 'PRIMARY' });
    expect(result.success).toBe(true);
  });

  it('rejects invalid level filter', () => {
    const result = subjectQuerySchema.safeParse({ level: 'ALL' });
    expect(result.success).toBe(false);
  });
});
