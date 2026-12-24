import { NextRequest } from 'next/server';

export function adminSession(schoolId: string, userId = '00000000000000000000000a') {
  return {
    user: { id: userId, schoolId, role: 'ADMIN' as const, email: 'admin@test.edu' },
    expires: '2099-01-01',
  };
}

export function teacherSession(schoolId: string, userId = '00000000000000000000000b') {
  return {
    user: { id: userId, schoolId, role: 'TEACHER' as const, email: 'teacher@test.edu' },
    expires: '2099-01-01',
  };
}

export function createGetRequest(url: string, headers?: Record<string, string>): NextRequest {
  return new NextRequest(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export function createPostRequest(url: string, body: unknown, headers?: Record<string, string>): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

export function createPatchRequest(url: string, body: unknown, headers?: Record<string, string>): NextRequest {
  return new NextRequest(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

export function createDeleteRequest(url: string, headers?: Record<string, string>): NextRequest {
  return new NextRequest(url, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export function createPutRequest(url: string, body: unknown, headers?: Record<string, string>): NextRequest {
  return new NextRequest(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}
