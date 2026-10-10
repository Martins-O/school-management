import { defineConfig } from 'vitest/config';
import path from 'path';

/**
 * Default `npm test` configuration — runs unit AND integration tests.
 *
 * This config previously excluded `*.int.test.ts`, which made `npm test`
 * byte-for-byte identical to `npm run test:unit` and meant the tenant-isolation
 * integration tests only ran when someone remembered to invoke them by hand.
 * CI ran `test:coverage`, which inherits this file, so those tests had never
 * executed in CI at all.
 *
 * Playwright specs under tests/e2e stay excluded here; they run via
 * `npm run test:e2e`.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    globals: true,
    include: ['**/*.test.ts', '**/*.test.tsx'],
    exclude: [
      '**/node_modules/**',
      '**/.next/**',
      'tests/e2e/**',
      '.opencode/**',
      '.qodo/**',
      'loadtests/**',
    ],
    // Integration tests boot a real in-memory MongoDB per file. Running many
    // at once is memory-heavy, so cap the pool.
    testTimeout: 30000,
    hookTimeout: 30000,
    pool: 'forks',
    maxWorkers: 2,
    coverage: {
      provider: 'v8',
      // Previously unset, which meant coverage only counted files a unit test
      // happened to import — 84 of 394 source files. The reported number was
      // survivorship bias, not a measure of the codebase.
      include: [
        'app/**/*.{ts,tsx}',
        'lib/**/*.{ts,tsx}',
        'utils/**/*.{ts,tsx}',
        'hooks/**/*.{ts,tsx}',
      ],
      exclude: [
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.int.test.ts',
        '**/__tests__/**',
        '**/node_modules/**',
        '**/.next/**',
        'app/**/layout.tsx',
        'app/**/loading.tsx',
        'app/**/error.tsx',
        'app/**/global-error.tsx',
        'app/**/not-found.tsx',
        'tests/**',
        'server/**',
        'scripts/**',
      ],
      thresholds: {
        // Measured baseline across the whole codebase, not just files a test
        // happens to import. The old config reported 63.8% while covering only
        // 84 of 394 source files; with an honest `include` the true figure is
        // ~28%. These sit just below current actuals so the gate fails if
        // coverage ever drops. Raise them deliberately as work lands.
        lines: 28,
        functions: 38,
        branches: 25,
        statements: 27,
      },
    },
  },
});