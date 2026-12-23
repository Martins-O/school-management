import type { APIRequestContext, Page } from '@playwright/test';

/**
 * Credentials for the seeded E2E tenant. Supplied via environment so no real
 * credential is committed.
 */
export const E2E_EMAIL = process.env.TEST_ADMIN_EMAIL;
export const E2E_PASSWORD = process.env.TEST_ADMIN_PASSWORD;
export const E2E_SLUG = process.env.TEST_SCHOOL_SLUG;

/**
 * Whether database-backed E2E tests can run.
 *
 * The previous suite hit `POST /api/auth/login`, which does not exist — auth is
 * NextAuth at `/api/auth/[...nextauth]`. That request always failed, the token
 * was always empty, and seven tests began with `if (!authToken) return;`, so
 * they reported PASS without asserting anything.
 *
 * `test.skip(!canAuthenticate(), ...)` is used instead: the run output shows
 * these tests as skipped *with a reason*, which is visible, rather than
 * silently green.
 */
export function canAuthenticate(): boolean {
  return Boolean(E2E_EMAIL && E2E_PASSWORD && E2E_SLUG);
}

export const SKIP_REASON =
  'Requires a seeded tenant: set TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD and TEST_SCHOOL_SLUG.';

/**
 * Wait for React to hydrate the page.
 *
 * In CI, WebKit can finish loading the page before React attaches its
 * listeners. `page.fill` then sets the DOM value without updating component
 * state, so the form submits empty credentials and stays on /auth/login.
 * React marks hydrated DOM nodes with `__react*` properties.
 */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const form = document.querySelector('form');
      return form !== null && Object.keys(form).some((key) => key.startsWith('__react'));
    },
    { timeout: 15_000 }
  );
}

/**Open the login page for the seeded tenant, fill the form and submit it. */
export async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto(`/auth/login?slug=${E2E_SLUG}`);
  await waitForHydration(page);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
}

/**
 * Sign in through NextAuth's credentials provider and return a request context
 * that carries the resulting session cookie.
 *
 * The correct sequence is CSRF token first, then the callback POST:
 *   GET  /api/auth/csrf                  -> { csrfToken }
 *   POST /api/auth/callback/credentials  -> sets next-auth.session-token
 */
export async function authenticate(request: APIRequestContext): Promise<APIRequestContext> {
  if (!canAuthenticate()) {
    throw new Error(SKIP_REASON);
  }

  // Give each sign-in helper call its own client IP so parallel tests do not
  // share the sign-in rate-limit window.
  const clientIp = `198.51.100.${1 + Math.floor(Math.random() * 250)}`;

  const csrfRes = await request.get('/api/auth/csrf', { headers: { 'x-real-ip': clientIp } });
  if (!csrfRes.ok()) {
    throw new Error(`Failed to fetch CSRF token (${csrfRes.status()})`);
  }
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };

  const form = new URLSearchParams({
    csrfToken,
    email: E2E_EMAIL!,
    password: E2E_PASSWORD!,
    slug: E2E_SLUG!,
    json: 'true',
  });

  const loginRes = await request.post('/api/auth/callback/credentials', {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'x-real-ip': clientIp },
    data: form.toString(),
  });

  // NextAuth returns a redirect payload; a failed sign-in yields 401/200+error.
  const cookies = loginRes.headers()['set-cookie'] ?? '';
  if (!cookies.includes('next-auth.session-token') && !cookies.includes('__Secure-next-auth.session-token')) {
    throw new Error(
      `Sign-in did not return a session cookie. Check TEST_ADMIN_EMAIL/PASSWORD/SLUG (status ${loginRes.status()}).`
    );
  }

  return request;
}