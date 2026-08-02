import { APIRequestContext, expect } from '@playwright/test';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

export async function apiGet<T = unknown>(
  request: APIRequestContext,
  path: string,
  token?: string,
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await request.get(`/api${path}`, { headers });
  return res.json() as Promise<ApiResponse<T>>;
}

export async function apiPost<T = unknown>(
  request: APIRequestContext,
  path: string,
  body: unknown,
  token?: string,
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await request.post(`/api${path}`, { headers, data: JSON.stringify(body) });
  return res.json() as Promise<ApiResponse<T>>;
}

export async function apiPatch<T = unknown>(
  request: APIRequestContext,
  path: string,
  body: unknown,
  token?: string,
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await request.patch(`/api${path}`, { headers, data: JSON.stringify(body) });
  return res.json() as Promise<ApiResponse<T>>;
}

export async function apiDelete<T = unknown>(
  request: APIRequestContext,
  path: string,
  token?: string,
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await request.delete(`/api${path}`, { headers });
  return res.json() as Promise<ApiResponse<T>>;
}

export async function expectSuccessResponse<T>(response: ApiResponse<T>, expectedStatus = 200) {
  expect(response.success).toBe(true);
  expect(response.data).toBeDefined();
}

export async function expectErrorResponse(response: ApiResponse, expectedCode?: string) {
  expect(response.success).toBe(false);
  expect(response.error).toBeDefined();
  if (expectedCode) expect(response.code).toBe(expectedCode);
}
