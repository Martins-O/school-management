import { describe, it, expect } from 'vitest';
import {
  bulkGradeSchema,
  gradeQuerySchema,
  updateGradeSchema,
} from '@/lib/validation/grade';

const validRecord = {
  studentId: '507f1f77bcf86cd799439011',
  score: 85,
  maxScore: 100,
};

const validBulkGrade = {
  subjectId: '507f1f77bcf86cd799439011',
  classId: '507f1f77bcf86cd799439012',
  term: 'Term 1',
  academicYear: '2025/2026',
  records: [validRecord],
};

describe('bulkGradeSchema', () => {
  it('accepts valid bulk grade data', () => {
    const result = bulkGradeSchema.safeParse(validBulkGrade);
    expect(result.success).toBe(true);
  });

  it('accepts score of 0', () => {
    const result = bulkGradeSchema.safeParse({
      ...validBulkGrade,
      records: [{ ...validRecord, score: 0 }],
    });
    expect(result.success).toBe(true);
  });

  it('accepts score equal to maxScore', () => {
    const result = bulkGradeSchema.safeParse({
      ...validBulkGrade,
      records: [{ ...validRecord, score: 100, maxScore: 100 }],
    });
    expect(result.success).toBe(true);
  });

  it('rejects negative score', () => {
    const result = bulkGradeSchema.safeParse({
      ...validBulkGrade,
      records: [{ ...validRecord, score: -1 }],
    });
    expect(result.success).toBe(false);
  });

  it('rejects maxScore less than 1', () => {
    const result = bulkGradeSchema.safeParse({
      ...validBulkGrade,
      records: [{ ...validRecord, maxScore: 0 }],
    });
    expect(result.success).toBe(false);
  });

  it('rejects missing subjectId', () => {
    const result = bulkGradeSchema.safeParse({ ...validBulkGrade, subjectId: '' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid subjectId format', () => {
    const result = bulkGradeSchema.safeParse({ ...validBulkGrade, subjectId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid classId format', () => {
    const result = bulkGradeSchema.safeParse({ ...validBulkGrade, classId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects missing term', () => {
    const result = bulkGradeSchema.safeParse({ ...validBulkGrade, term: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing academicYear', () => {
    const result = bulkGradeSchema.safeParse({ ...validBulkGrade, academicYear: '' });
    expect(result.success).toBe(false);
  });

  it('rejects empty records array', () => {
    const result = bulkGradeSchema.safeParse({ ...validBulkGrade, records: [] });
    expect(result.success).toBe(false);
  });

  it('rejects invalid studentId in record', () => {
    const result = bulkGradeSchema.safeParse({
      ...validBulkGrade,
      records: [{ studentId: 'bad', score: 50, maxScore: 100 }],
    });
    expect(result.success).toBe(false);
  });
});

describe('gradeQuerySchema', () => {
  it('defaults page and limit', () => {
    const result = gradeQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(50);
    }
  });

  it('coerces string page to number', () => {
    const result = gradeQuerySchema.safeParse({ page: '3' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
    }
  });

  it('rejects negative page', () => {
    const result = gradeQuerySchema.safeParse({ page: '-1' });
    expect(result.success).toBe(false);
  });

  it('rejects limit above 200', () => {
    const result = gradeQuerySchema.safeParse({ limit: '300' });
    expect(result.success).toBe(false);
  });

  it('accepts optional filters', () => {
    const result = gradeQuerySchema.safeParse({
      studentId: '507f1f77bcf86cd799439011',
      classId: '507f1f77bcf86cd799439012',
      subjectId: '507f1f77bcf86cd799439013',
      term: 'Term 1',
      academicYear: '2025/2026',
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid studentId filter', () => {
    const result = gradeQuerySchema.safeParse({ studentId: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid classId filter', () => {
    const result = gradeQuerySchema.safeParse({ classId: 'bad' });
    expect(result.success).toBe(false);
  });
});

describe('updateGradeSchema', () => {
  it('accepts score update', () => {
    const result = updateGradeSchema.safeParse({ score: 90 });
    expect(result.success).toBe(true);
  });

  it('accepts score and maxScore update', () => {
    const result = updateGradeSchema.safeParse({ score: 90, maxScore: 100 });
    expect(result.success).toBe(true);
  });

  it('rejects negative score', () => {
    const result = updateGradeSchema.safeParse({ score: -5 });
    expect(result.success).toBe(false);
  });

  it('rejects maxScore less than 1', () => {
    const result = updateGradeSchema.safeParse({ score: 50, maxScore: 0 });
    expect(result.success).toBe(false);
  });

  it('accepts maxScore optional', () => {
    const result = updateGradeSchema.safeParse({ score: 75 });
    expect(result.success).toBe(true);
  });
});
