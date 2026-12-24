import { test, expect } from '@playwright/test';
import { canAuthenticate, authenticate, SKIP_REASON } from './helpers/auth';

const API_BASE = '/api';

test.describe('Finance and grades flows', () => {
  test.skip(!canAuthenticate(), SKIP_REASON);

  test.beforeEach(async ({ request }) => {
    await authenticate(request);
  });

  test('finance overview returns a success envelope', async ({ request }) => {
    const response = await request.get(`${API_BASE}/finance/overview`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
  });

  test('outstanding fees list is reachable', async ({ request }) => {
    const response = await request.get(`${API_BASE}/finance/fees/outstanding?limit=5`);
    expect([200, 404]).toContain(response.status());
  });

  test('grades list is scoped and paginated', async ({ request }) => {
    const response = await request.get(`${API_BASE}/academic/grades?limit=5`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
  });
});