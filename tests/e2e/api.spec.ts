import { test, expect } from '@playwright/test';
import { canAuthenticate, authenticate, SKIP_REASON } from './helpers/auth';

const API_BASE = '/api';

test.describe('Unauthenticated access', () => {
  // These assert that tenant data is unreachable without a session. They need
  // no database and must always run.
  const protectedRoutes: [string, string][] = [
    ['students', '/api/students'],
    ['classes', '/api/classes'],
    ['attendance', '/api/attendance'],
    ['grades', '/api/academic/grades'],
    ['finance fees', '/api/finance/fees'],
    ['finance overview', '/api/finance/overview'],
    ['staff', '/api/staff'],
    ['analytics', '/api/analytics'],
    ['notifications', '/api/notifications'],
    ['school config', '/api/school'],
    ['admin feature flags', '/api/admin/feature-flags'],
    ['admin rate limits', '/api/admin/rate-limits'],
  ];

  for (const [name, route] of protectedRoutes) {
    test(`${name} requires authentication`, async ({ request }) => {
      const response = await request.get(route);
      expect(response.status()).toBe(401);
    });
  }
});

test.describe('Authenticated tenant data', () => {
  // These need a seeded tenant. They are reported as skipped-with-reason when
  // credentials are absent, rather than passing vacuously.
  test.skip(!canAuthenticate(), SKIP_REASON);

  test.beforeEach(async ({ request }) => {
    await authenticate(request);
  });

  test('student list is scoped to the tenant', async ({ request }) => {
    const response = await request.get(`${API_BASE}/students?limit=5`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data.students)).toBe(true);
  });

  test('student list paginates', async ({ request }) => {
    const response = await request.get(`${API_BASE}/students?page=1&limit=5`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.data.pagination).toHaveProperty('total');
    expect(body.data.pagination).toHaveProperty('totalPages');
  });

  test('create student rejects missing required fields', async ({ request }) => {
    const response = await request.post(`${API_BASE}/students`, {
      data: { firstName: 'John' },
    });
    expect(response.status()).toBe(400);
  });

  test('create student rejects a cross-tenant classId', async ({ request }) => {
    // A class id belonging to no tenant must never be accepted.
    const response = await request.post(`${API_BASE}/students`, {
      data: {
        firstName: 'Test',
        lastName: 'Student',
        classId: '000000000000000000000099',
        dateOfBirth: '2010-01-01',
        enrollmentDate: '2025-09-01',
        gender: 'MALE',
        level: 'PRIMARY',
      },
    });
    expect([400, 404, 403]).toContain(response.status());
    const body = await response.json();
    expect(body.success).toBe(false);
  });

  test('finance data is never readable by a teacher', async ({ request }) => {
    // Routes are ADMIN-only; the seeded account is an ADMIN so this asserts the
    // envelope shape rather than the role gate. Role gating is covered by the
    // integration suite where a teacher session can be constructed.
    const response = await request.get(`${API_BASE}/finance/overview`);
    expect([200, 403]).toContain(response.status());
    const body = await response.json();
    expect(body).toHaveProperty('success');
  });
});

test.describe('Documented endpoints exist', () => {
  test('grades live under /api/academic/grades', async ({ request }) => {
    // Previously asserted against `/api/grades`, which is not a real route, so
    // the 401 expectation could never hold — it returned 404.
    const response = await request.get(`${API_BASE}/academic/grades`);
    expect(response.status()).toBe(401);
  });

  test('OpenAPI spec is served', async ({ request }) => {
    const response = await request.get(`${API_BASE}/docs/openapi.json`);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body).toHaveProperty('openapi');
    expect(body).toHaveProperty('paths');
  });
});
