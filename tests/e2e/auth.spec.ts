import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('should redirect unauthenticated users to login', async ({ page }) => {
    await page.goto('/students');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('should display login form', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should reject invalid credentials', async ({ page }) => {
    await page.goto('/auth/login');
    await page.fill('input[name="email"]', 'nonexistent@example.com');
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('should show forgot password page', async ({ page }) => {
    await page.goto('/auth/forgot-password');
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });

  test('should show reset password page with token', async ({ page }) => {
    await page.goto('/auth/reset-password?token=validtoken123');
    await expect(page.locator('input[name="password"]')).toBeVisible();
  });
});

test.describe('Health Check', () => {
  test('should return 200 on health endpoint', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();
  });

  test('should return DB status when probed', async ({ request }) => {
    const response = await request.get('/api/health?probe=db');
    const body = await response.json();
    expect(body).toHaveProperty('status');
  });
});

test.describe('Status Page', () => {
  test('should render status page', async ({ page }) => {
    await page.goto('/status');
    await expect(page.locator('h1')).toBeVisible();
  });
});
