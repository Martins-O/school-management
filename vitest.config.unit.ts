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
    exclude: ['**/*.int.test.ts', '**/node_modules/**', 'tests/e2e/**'],
  },
});
