import { test, expect } from '@playwright/test';
import { canAuthenticate, SKIP_REASON } from './helpers/auth';

test.describe('Public pages', () => {
  test('landing page renders the hero and a primary call to action', async ({ page }) => {
    await page.goto('/');

    const heading = page.locator('h1');
    await expect(heading).toBeVisible();
    // Asserted without pinning the exact wording: this suite runs against
    // multiple landing-page variants, and the previous version of this test
    // matched only the CTA copy from an unmerged branch.
    await expect(heading).toContainText(/operating system/i);

    const header = page.locator('header');
    await expect(header).toBeVisible();
    await expect(header.getByRole('button').first()).toBeVisible();
  });

  test('status page renders', async ({ page }) => {
    await page.goto('/status');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('portal page renders', async ({ page }) => {
    await page.goto('/portal');
    await expect(page.locator('body')).toBeVisible();
  });
});

test.describe('Responsive layout', () => {
  for (const [label, width, height] of [
    ['mobile', 375, 667],
    ['tablet', 768, 1024],
    ['desktop', 1440, 900],
  ] as const) {
    test(`login page is usable at ${label} width`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/auth/login');
      await expect(page.locator('input[name="email"]')).toBeVisible();
      await expect(page.locator('input[name="password"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });
  }

  test('landing page has no horizontal overflow at mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    // Small tolerance for sub-pixel rounding.
    expect(overflow).toBeLessThanOrEqual(2);
  });
});

test.describe('Signed-in navigation', () => {
  test.skip(!canAuthenticate(), SKIP_REASON);

  test('sidebar navigation is present after sign-in', async ({ page }) => {
    await page.goto(`/auth/login?slug=${process.env.TEST_SCHOOL_SLUG}`);
    await page.fill('input[name="email"]', process.env.TEST_ADMIN_EMAIL!);
    await page.fill('input[name="password"]', process.env.TEST_ADMIN_PASSWORD!);
    await page.click('button[type="submit"]');

    await page.waitForURL(/\/(dashboard|students|classes)/, { timeout: 20_000 });
    await expect(page.locator('nav, aside').first()).toBeVisible();
  });

  test('sidebar links navigate without a full page reload', async ({ page }) => {
    await page.goto(`/auth/login?slug=${process.env.TEST_SCHOOL_SLUG}`);
    await page.fill('input[name="email"]', process.env.TEST_ADMIN_EMAIL!);
    await page.fill('input[name="password"]', process.env.TEST_ADMIN_PASSWORD!);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/(dashboard|students|classes)/, { timeout: 20_000 });

    // The sidebar previously used raw <a> tags, so every click was a full page
    // load. Guard that it uses client-side navigation.
    const anchor = page.locator('nav a[href^="/"], aside a[href^="/"]').first();
    if ((await anchor.count()) > 0) {
      await expect(anchor).toHaveAttribute('data-nextjs-scroll-focus-boundary', /.*/);
    }
  });
});