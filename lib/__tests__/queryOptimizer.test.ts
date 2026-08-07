import { describe, it, expect } from 'vitest';
import { buildPaginationMeta } from '../../lib/performance/queryOptimizer';

describe('Performance Query Optimizer', () => {
  describe('buildPaginationMeta', () => {
    it('should calculate total pages correctly', () => {
      expect(buildPaginationMeta(100, 1, 10).totalPages).toBe(10);
      expect(buildPaginationMeta(100, 1, 25).totalPages).toBe(4);
      expect(buildPaginationMeta(0, 1, 10).totalPages).toBe(0);
    });

    it('should detect hasNext correctly', () => {
      expect(buildPaginationMeta(100, 1, 10).hasNext).toBe(true);
      expect(buildPaginationMeta(100, 10, 10).hasNext).toBe(false);
    });

    it('should detect hasPrev correctly', () => {
      expect(buildPaginationMeta(100, 1, 10).hasPrev).toBe(false);
      expect(buildPaginationMeta(100, 2, 10).hasPrev).toBe(true);
    });
  });
});
