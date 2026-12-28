import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.BASE_URL || 'http://localhost:3000';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  // Each project uses its own client IP so browser sign-ins do not share one
  // sign-in rate-limit window across parallel projects.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], extraHTTPHeaders: { 'x-real-ip': '198.51.100.11' } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], extraHTTPHeaders: { 'x-real-ip': '198.51.100.12' } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], extraHTTPHeaders: { 'x-real-ip': '198.51.100.13' } } },
  ],
  // Always manage the server. This was `undefined` when CI was set, so the CI
  // job had nothing listening and every spec failed with ECONNREFUSED :3000.
  // `reuseExistingServer` is disabled in CI so a run cannot silently attach to
  // a stale local process.
  webServer: {
    command: 'npm run dev:e2e',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});