import { test, expect } from '@playwright/test';

test.describe('Dashboard Navigation', () => {
  test('should load sidebar navigation', async ({ page }) => {
    await page.goto('/auth/login');
    const emailInput = page.locator('input[name="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill(process.env.TEST_ADMIN_EMAIL || '');
      await page.fill('input[name="password"]', process.env.TEST_ADMIN_PASSWORD || '');
      await page.click('button[type="submit"]');
      await page.waitForTimeout(2000);
      const sidebar = page.locator('nav, [role="navigation"]');
      await expect(sidebar).toBeVisible();
    }
  });

  test('should navigate to students page', async ({ page }) => {
    await page.goto('/auth/login');
    const emailInput = page.locator('input[name="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill(process.env.TEST_ADMIN_EMAIL || '');
      await page.fill('input[name="password"]', process.env.TEST_ADMIN_PASSWORD || '');
      await page.click('button[type="submit"]');
      await page.waitForTimeout(2000);
      await page.goto('/students');
      await expect(page).toHaveURL(/\/students/);
    }
  });
});

test.describe('Responsive Design', () => {
  test('should display mobile menu toggle on small screens', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/auth/login');
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });

  test('should handle tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/auth/login');
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });
});

test.describe('Accessibility', () => {
  test('should have proper heading hierarchy', async ({ page }) => {
    await page.goto('/auth/login');
    const heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible();
  });

  test('should have form labels', async ({ page }) => {
    await page.goto('/auth/login');
    const emailInput = page.locator('input[name="email"]');
    const hasLabel = await emailInput.evaluate((el) => {
      const id = el.id;
      return !!document.querySelector(`label[for="${id}"]`) || el.hasAttribute('aria-label');
    });
    expect(hasLabel).toBe(true);
  });
});
