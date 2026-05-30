import { NextResponse } from 'next/server';

export function apiSuccess<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiCreated<T>(data: T) {
  return apiSuccess(data, 201);
}

export function apiError(error: string, status: number = 400, code?: string) {
  const body: { success: false; error: string; code?: string } = {
    success: false,
    error,
  };

  if (code) {
    body.code = code;
  }

  return NextResponse.json(body, { status });
}

export function apiBadRequest(error: string, code?: string) {
  return apiError(error, 400, code);
}

export function apiUnauthorized(error: string = 'Unauthorized', code?: string) {
  return apiError(error, 401, code);
}

export function apiForbidden(error: string = 'Forbidden', code?: string) {
  return apiError(error, 403, code);
}

export function apiNotFound(error: string = 'Not found', code?: string) {
  return apiError(error, 404, code);
}

export function apiConflict(error: string = 'Conflict', code?: string) {
  return apiError(error, 409, code);
}

export function apiTooMany(error: string = 'Too many requests', code?: string) {
  return apiError(error, 429, code);
}

export function apiServerError(error: string = 'Internal server error') {
  return apiError(error, 500);
}
