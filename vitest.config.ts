import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    globals: true,
    exclude: ['**/*.int.test.ts', 'tests/e2e/**', 'node_modules/**', '.opencode/**'],
    coverage: {
      provider: 'v8',
      thresholds: {
        lines: 48,
        functions: 40,
        branches: 40,
        statements: 45,
      },
    },
  },
});
