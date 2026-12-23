import { defineConfig } from 'vitest/config';
import path from 'path';

/**
 * Unit tests only — the fast inner-loop suite.
 *
 * `npm test` (vitest.config.ts) runs unit AND integration; use this when you
 * want the quick signal without booting in-memory MongoDB.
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
      '**/*.int.test.ts',
      '**/node_modules/**',
      '**/.next/**',
      'tests/e2e/**',
      '.opencode/**',
      '.qodo/**',
      'loadtests/**',
    ],
  },
});