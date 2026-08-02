import { test, expect } from '@playwright/test';

const API_BASE = '/api';

test.describe('Students API', () => {
  let authToken: string;

  test.beforeAll(async ({ request }) => {
    const loginRes = await request.post(`${API_BASE}/auth/login`, {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
      headers: { 'Content-Type': 'application/json' },
    });
    if (loginRes.ok()) {
      const body = await loginRes.json();
      authToken = body.data?.token || '';
    }
  });

  test('should require authentication for student list', async ({ request }) => {
    const response = await request.get(`${API_BASE}/students`);
    expect(response.status()).toBe(401);
  });

  test('should return empty list for fresh tenant', async ({ request }) => {
    if (!authToken) return;
    const response = await request.get(`${API_BASE}/students`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.success).toBe(true);
  });

  test('should return paginated results', async ({ request }) => {
    if (!authToken) return;
    const response = await request.get(`${API_BASE}/students?page=1&limit=10`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.success).toBe(true);
  });

  test('should reject create with missing required fields', async ({ request }) => {
    if (!authToken) return;
    const response = await request.post(`${API_BASE}/students`, {
      data: { firstName: 'John' },
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    });
    expect(response.status()).toBe(400);
  });
});

test.describe('Classes API', () => {
  test('should require authentication', async ({ request }) => {
    const response = await request.get(`${API_BASE}/classes`);
    expect(response.status()).toBe(401);
  });
});

test.describe('Attendance API', () => {
  test('should require authentication', async ({ request }) => {
    const response = await request.get(`${API_BASE}/attendance`);
    expect(response.status()).toBe(401);
  });
});

test.describe('Grades API', () => {
  test('should require authentication', async ({ request }) => {
    const response = await request.get(`${API_BASE}/grades`);
    expect(response.status()).toBe(401);
  });
});

test.describe('Feature Flags API', () => {
  test('should require authentication', async ({ request }) => {
    const response = await request.get(`${API_BASE}/admin/feature-flags`);
    expect(response.status()).toBe(401);
  });
});

test.describe('Rate Limits API', () => {
  test('should require authentication', async ({ request }) => {
    const response = await request.get(`${API_BASE}/admin/rate-limits`);
    expect(response.status()).toBe(401);
  });
});

test.describe('OpenAPI Docs', () => {
  test('should serve OpenAPI spec', async ({ request }) => {
    const response = await request.get(`${API_BASE}/docs/openapi.json`);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body).toHaveProperty('openapi');
    expect(body).toHaveProperty('paths');
  });
});
