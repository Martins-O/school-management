import { Page, expect } from '@playwright/test';

export async function loginAsAdmin(page: Page, email: string, password: string) {
  await page.goto('/auth/login');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await expect(page).not.toHaveURL(/\/auth\/login/);
}

export async function loginAsTeacher(page: Page, email: string, password: string) {
  await loginAsAdmin(page, email, password);
}

export async function expectUnauthorized(page: Page, url: string) {
  const response = await page.request.get(url);
  expect(response.status()).toBe(401);
}

export async function expectForbidden(page: Page, url: string) {
  const response = await page.request.get(url);
  expect(response.status()).toBe(403);
}
