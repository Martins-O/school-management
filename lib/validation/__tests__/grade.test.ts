import { describe, it, expect } from 'vitest';
import { bulkGradeSchema, updateGradeSchema, gradeQuerySchema } from '../grade';

const OBJECT_ID = '507f1f77bcf86cd799439011';
const OTHER_ID = '507f1f77bcf86cd799439022';

describe('grade validation (DATA-05)', () => {
  describe('bulkGradeSchema', () => {
    const base = {
      subjectId: OBJECT_ID,
      classId: OTHER_ID,
      term: 'Term 1',
      academicYear: '2025/2026',
    };

    it('accepts a valid sheet', () => {
      const res = bulkGradeSchema.safeParse({
        ...base,
        records: [{ studentId: OBJECT_ID, score: 88, maxScore: 100 }],
      });
      expect(res.success).toBe(true);
    });

    it('accepts a score equal to the maximum', () => {
      const res = bulkGradeSchema.safeParse({
        ...base,
        records: [{ studentId: OBJECT_ID, score: 100, maxScore: 100 }],
      });
      expect(res.success).toBe(true);
    });

    it('rejects a score above the maximum', () => {
      // Previously accepted. Produced a 5000% percentage, which fell through
      // every grade boundary and rendered as "F" on the report card.
      const res = bulkGradeSchema.safeParse({
        ...base,
        records: [{ studentId: OBJECT_ID, score: 500, maxScore: 10 }],
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0].message).toMatch(/cannot exceed/i);
      }
    });

    it('rejects a negative score', () => {
      const res = bulkGradeSchema.safeParse({
        ...base,
        records: [{ studentId: OBJECT_ID, score: -5, maxScore: 100 }],
      });
      expect(res.success).toBe(false);
    });

    it('rejects an unrealistically high maximum', () => {
      const res = bulkGradeSchema.safeParse({
        ...base,
        records: [{ studentId: OBJECT_ID, score: 1, maxScore: 9_999_999 }],
      });
      expect(res.success).toBe(false);
    });

    it('rejects a malformed student id', () => {
      const res = bulkGradeSchema.safeParse({
        ...base,
        records: [{ studentId: 'not-an-id', score: 10, maxScore: 100 }],
      });
      expect(res.success).toBe(false);
    });

    it('rejects an empty record list', () => {
      const res = bulkGradeSchema.safeParse({ ...base, records: [] });
      expect(res.success).toBe(false);
    });
  });

  describe('updateGradeSchema', () => {
    it('accepts a score within bounds', () => {
      const res = updateGradeSchema.safeParse({ score: 45, maxScore: 60 });
      expect(res.success).toBe(true);
    });

    it('accepts a score with no maxScore supplied', () => {
      const res = updateGradeSchema.safeParse({ score: 45 });
      expect(res.success).toBe(true);
    });

    it('rejects a score above the supplied maxScore', () => {
      const res = updateGradeSchema.safeParse({ score: 90, maxScore: 60 });
      expect(res.success).toBe(false);
    });
  });

  describe('gradeQuerySchema', () => {
    it('applies defaults', () => {
      const res = gradeQuerySchema.safeParse({});
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.page).toBe(1);
        expect(res.data.limit).toBe(50);
      }
    });

    it('caps the page size', () => {
      const res = gradeQuerySchema.safeParse({ limit: '5000' });
      expect(res.success).toBe(false);
    });
  });
});