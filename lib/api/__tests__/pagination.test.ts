import { describe, it, expect } from 'vitest';
import { buildPaginationMeta } from '../../lib/performance/queryOptimizer';

describe('Query Optimizer', () => {
  describe('buildPaginationMeta', () => {
    it('should calculate pagination correctly', () => {
      const meta = buildPaginationMeta(100, 1, 20);
      expect(meta).toEqual({
        total: 100,
        page: 1,
        limit: 20,
        totalPages: 5,
        hasNext: true,
        hasPrev: false,
      });
    });

    it('should handle last page', () => {
      const meta = buildPaginationMeta(100, 5, 20);
      expect(meta.hasNext).toBe(false);
      expect(meta.hasPrev).toBe(true);
    });

    it('should handle single page', () => {
      const meta = buildPaginationMeta(5, 1, 20);
      expect(meta.totalPages).toBe(1);
      expect(meta.hasNext).toBe(false);
      expect(meta.hasPrev).toBe(false);
    });

    it('should handle empty results', () => {
      const meta = buildPaginationMeta(0, 1, 20);
      expect(meta.totalPages).toBe(0);
      expect(meta.hasNext).toBe(false);
    });
  });
});
