import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSuccessResponse, createErrorResponse, createPaginatedResponse } from '../lib/api/response';

describe('API Response Helpers', () => {
  describe('createSuccessResponse', () => {
    it('should create success response with data', () => {
      const res = createSuccessResponse({ id: 1, name: 'Test' });
      expect(res).toEqual({
        success: true,
        data: { id: 1, name: 'Test' },
      });
    });

    it('should create success response with custom status code', () => {
      const res = createSuccessResponse({ id: 1 }, 201);
      expect(res.success).toBe(true);
    });
  });

  describe('createErrorResponse', () => {
    it('should create error response with message', () => {
      const res = createErrorResponse('Not found', 404);
      expect(res).toEqual({
        success: false,
        error: 'Not found',
      });
    });

    it('should create error response with code', () => {
      const res = createErrorResponse('Invalid input', 400, 'VALIDATION_ERROR');
      expect(res.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('createPaginatedResponse', () => {
    it('should create paginated response', () => {
      const res = createPaginatedResponse(
        [{ id: 1 }, { id: 2 }],
        { total: 10, page: 1, limit: 2 },
      );
      expect(res.data).toHaveLength(2);
      expect(res.pagination).toEqual({
        total: 10,
        page: 1,
        limit: 2,
        totalPages: 5,
        hasNext: true,
        hasPrev: false,
      });
    });
  });
});
