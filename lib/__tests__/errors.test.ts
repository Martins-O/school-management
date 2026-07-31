import { describe, it, expect } from 'vitest';
import { AppError, BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TenantError, handleApiError } from '../lib/api/errors';

describe('API Errors', () => {
  it('should create AppError with correct properties', () => {
    const error = new AppError('Test error', 'TEST_ERROR', 422);
    expect(error.message).toBe('Test error');
    expect(error.code).toBe('TEST_ERROR');
    expect(error.statusCode).toBe(422);
    expect(error.name).toBe('AppError');
  });

  it('should create BadRequestError', () => {
    const error = new BadRequestError('Invalid input');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('BAD_REQUEST');
  });

  it('should create UnauthorizedError', () => {
    const error = new UnauthorizedError();
    expect(error.statusCode).toBe(401);
  });

  it('should create ForbiddenError', () => {
    const error = new ForbiddenError();
    expect(error.statusCode).toBe(403);
  });

  it('should create NotFoundError with resource and id', () => {
    const error = new NotFoundError('Student', '123');
    expect(error.message).toContain('Student');
    expect(error.message).toContain('123');
    expect(error.statusCode).toBe(404);
  });

  it('should create ConflictError', () => {
    const error = new ConflictError();
    expect(error.statusCode).toBe(409);
  });

  it('should create TenantError', () => {
    const error = new TenantError();
    expect(error.statusCode).toBe(403);
    expect(error.code).toBe('TENANT_VIOLATION');
  });

  it('should handle AppError in handleApiError', () => {
    const error = new NotFoundError('User');
    const result = handleApiError(error);
    expect(result.statusCode).toBe(404);
    expect(result.code).toBe('NOT_FOUND');
  });

  it('should handle unknown errors', () => {
    const result = handleApiError(new Error('Something broke'));
    expect(result.statusCode).toBe(500);
    expect(result.code).toBe('INTERNAL_ERROR');
  });
});
