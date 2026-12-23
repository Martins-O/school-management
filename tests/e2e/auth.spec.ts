import { test, expect } from '@playwright/test';
import { canAuthenticate, SKIP_REASON } from './helpers/auth';

test.describe('Sign-in form', () => {
  test('renders labelled email and password fields', async ({ page }) => {
    await page.goto('/auth/login');

    const email = page.locator('input[name="email"]');
    const password = page.locator('input[name="password"]');

    await expect(email).toBeVisible();
    await expect(password).toBeVisible();

    // WCAG 1.3.1 / 4.1.2: each control needs an id and an associated label.
    // The suite previously looked for input[name="email"], which did not exist.
    await expect(email).toHaveAttribute('id', 'login-email');
    await expect(password).toHaveAttribute('id', 'login-password');
    await expect(page.locator('label[for="login-email"]')).toHaveCount(1);
    await expect(page.locator('label[for="login-password"]')).toHaveCount(1);
  });

  test('submit control has an accessible name', async ({ page }) => {
    await page.goto('/auth/login');
    const submit = page.locator('button[type="submit"]');
    await expect(submit).toBeVisible();
    await expect(submit).not.toBeEmpty();
  });

  test('invalid credentials keep the user on the login page', async ({ page }) => {
    await page.goto('/auth/login');
    await page.fill('input[name="email"]', 'definitely-not-a-real-user@example.com');
    await page.fill('input[name="password"]', 'wrong-password-123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('password visibility can be toggled', async ({ page }) => {
    await page.goto('/auth/login');
    const password = page.locator('input[name="password"]');
    await expect(password).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: /show password/i }).click();
    await expect(password).toHaveAttribute('type', 'text');

    await page.getByRole('button', { name: /hide password/i }).click();
    await expect(password).toHaveAttribute('type', 'password');
  });

  test('CSRF token endpoint is available', async ({ request }) => {
    const res = await request.get('/api/auth/csrf');
    expect(res.ok()).toBeTruthy();
    expect(await res.json()).toHaveProperty('csrfToken');
  });
});

test.describe('Protected routes', () => {
  test('redirects an unauthenticated visitor to login', async ({ page }) => {
    await page.goto('/students');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('forgot-password page renders a form', async ({ page }) => {
    await page.goto('/auth/forgot-password');
    await expect(page.locator('form')).toBeVisible();
  });

  test('reset-password page accepts a token parameter', async ({ page }) => {
    await page.goto('/auth/reset-password?token=test-token');
    await expect(page.locator('form')).toBeVisible();
  });
});

test.describe('Signed-in session', () => {
  test.skip(!canAuthenticate(), SKIP_REASON);

  test('valid credentials establish a dashboard session', async ({ page }) => {
    await page.goto(`/auth/login?slug=${process.env.TEST_SCHOOL_SLUG}`);
    await page.fill('input[name="email"]', process.env.TEST_ADMIN_EMAIL!);
    await page.fill('input[name="password"]', process.env.TEST_ADMIN_PASSWORD!);
    await page.click('button[type="submit"]');

    // Web-first wait instead of a fixed sleep.
    await page.waitForURL(/\/(dashboard|students|classes)/, { timeout: 20_000 });
  });
});