import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import * as Sentry from '@sentry/nextjs';

export interface ApiError {
  message: string;
  code: string;
  statusCode: number;
  details?: unknown;
}

export class AppError extends Error implements ApiError {
  code: string;
  statusCode: number;
  details?: unknown;

  constructor(message: string, code: string, statusCode: number = 500, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message: string = 'Bad request', details?: unknown) {
    super(message, 'BAD_REQUEST', 400, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 'UNAUTHORIZED', 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(message, 'FORBIDDEN', 403);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource', id?: string) {
    super(id ? `${resource} with id ${id} not found` : `${resource} not found`, 'NOT_FOUND', 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource already exists') {
    super(message, 'CONFLICT', 409);
  }
}

export class TenantError extends AppError {
  constructor(message: string = 'Tenant isolation violation') {
    super(message, 'TENANT_VIOLATION', 403);
  }
}

export function handleApiError(error: unknown): { message: string; code: string; statusCode: number } {
  if (error instanceof AppError) {
    return { message: error.message, code: error.code, statusCode: error.statusCode };
  }

  if (error instanceof z.ZodError) {
    const messages = error.issues.map((e) => `${e.path.join('.')}: ${e.message}`);
    return { message: messages.join('; '), code: 'VALIDATION_ERROR', statusCode: 400 };
  }

  console.error('Unhandled API error:', error);

  // Attribute the event to the tenant/user from the session so triage in
  // Sentry can be scoped per school.
  const capture = async () => {
    let userId: string | undefined;
    let schoolId: string | undefined;
    try {
      const session = await getServerSession(authOptions);
      userId = session?.user?.id;
      schoolId = session?.user?.schoolId;
    } catch {
      // No session available (e.g. unauthenticated request) — skip attribution.
    }
    Sentry.captureException(error, {
      user: userId ? { id: userId } : undefined,
      tags: schoolId ? { schoolId } : undefined,
    });
  };
  void capture();

  return { message: 'Internal server error', code: 'INTERNAL_ERROR', statusCode: 500 };
}
