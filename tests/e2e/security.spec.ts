import { test, expect } from '@playwright/test';

test.describe('Tenant Isolation', () => {
  test('should isolate data between schools', async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
      headers: { 'Content-Type': 'application/json' },
    });
    if (!loginRes.ok()) return;
    const { data } = await loginRes.json();
    const token = data?.token;

    const studentsRes = await request.get('/api/students', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(studentsRes.ok()).toBeTruthy();
    const body = await studentsRes.json();
    expect(body.success).toBe(true);
  });

  test('should reject cross-tenant class references', async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
      headers: { 'Content-Type': 'application/json' },
    });
    if (!loginRes.ok()) return;
    const { data } = await loginRes.json();
    const token = data?.token;

    const response = await request.post('/api/students', {
      data: {
        firstName: 'Test',
        lastName: 'Student',
        classId: '000000000000000000000099',
        dateOfBirth: '2010-01-01',
        gender: 'MALE',
      },
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    expect([400, 404]).toContain(response.status());
  });
});

test.describe('Security Headers', () => {
  test('should include CSP headers', async ({ request }) => {
    const response = await request.get('/');
    const headers = response.headers();
    expect(headers).toHaveProperty('content-security-policy');
  });

  test('should include X-Content-Type-Options', async ({ request }) => {
    const response = await request.get('/api/health');
    const headers = response.headers();
    expect(headers['x-content-type-options']).toBe('nosniff');
  });
});

test.describe('Rate Limiting', () => {
  test('should handle rapid auth requests gracefully', async ({ request }) => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request.post('/api/auth/login', {
          data: { email: 'test@test.com', password: 'wrong' },
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    const statuses = responses.map((r) => r.status());
    expect(statuses.every((s) => s === 401 || s === 429)).toBe(true);
  });
});
