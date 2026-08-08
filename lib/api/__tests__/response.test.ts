import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiSuccess, apiCreated, apiError, apiBadRequest, apiUnauthorized, apiForbidden, apiNotFound, apiConflict, apiTooMany, apiServerError } from '../response';

describe('API Response Helpers', () => {
  describe('apiSuccess', () => {
    it('should create success response with data', () => {
      const res = apiSuccess({ id: 1, name: 'Test' });
      expect(res.status).toBe(200);
    });
  });

  describe('apiCreated', () => {
    it('should create 201 response', () => {
      const res = apiCreated({ id: 1 });
      expect(res.status).toBe(201);
    });
  });

  describe('apiError', () => {
    it('should create error response', () => {
      const res = apiError('Not found', 404);
      expect(res.status).toBe(404);
    });
  });

  describe('apiBadRequest', () => {
    it('should create 400 response', () => {
      const res = apiBadRequest('Invalid input');
      expect(res.status).toBe(400);
    });
  });

  describe('apiUnauthorized', () => {
    it('should create 401 response', () => {
      const res = apiUnauthorized();
      expect(res.status).toBe(401);
    });
  });

  describe('apiForbidden', () => {
    it('should create 403 response', () => {
      const res = apiForbidden();
      expect(res.status).toBe(403);
    });
  });

  describe('apiNotFound', () => {
    it('should create 404 response', () => {
      const res = apiNotFound();
      expect(res.status).toBe(404);
    });
  });

  describe('apiConflict', () => {
    it('should create 409 response', () => {
      const res = apiConflict();
      expect(res.status).toBe(409);
    });
  });

  describe('apiTooMany', () => {
    it('should create 429 response', () => {
      const res = apiTooMany();
      expect(res.status).toBe(429);
    });
  });

  describe('apiServerError', () => {
    it('should create 500 response', () => {
      const res = apiServerError();
      expect(res.status).toBe(500);
    });
  });
});
