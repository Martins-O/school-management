import { describe, it, expect } from 'vitest';
import { parsePagination, buildSortStage } from '../lib/api/pagination';

describe('Pagination Utility', () => {
  describe('parsePagination', () => {
    it('should parse valid pagination params', () => {
      const params = new URLSearchParams({ page: '2', limit: '10', sortOrder: 'asc' });
      const result = parsePagination(params);
      expect(result.page).toBe(2);
      expect(result.limit).toBe(10);
      expect(result.sortOrder).toBe('asc');
    });

    it('should use defaults for missing params', () => {
      const params = new URLSearchParams({});
      const result = parsePagination(params);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.sortOrder).toBe('desc');
    });

    it('should cap limit at 100', () => {
      const params = new URLSearchParams({ limit: '200' });
      const result = parsePagination(params);
      expect(result.limit).toBe(100);
    });
  });

  describe('buildSortStage', () => {
    it('should default to createdAt desc', () => {
      expect(buildSortStage()).toEqual({ createdAt: -1 });
    });

    it('should sort by specified field', () => {
      expect(buildSortStage('name', 'asc')).toEqual({ name: 1 });
    });
  });
});
