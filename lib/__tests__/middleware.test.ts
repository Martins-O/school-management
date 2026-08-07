import { describe, it, expect, vi } from 'vitest';
import { withTimeout, withRetry } from '../../lib/performance/middleware';

describe('Performance Middleware', () => {
  describe('withTimeout', () => {
    it('should resolve before timeout', async () => {
      const result = await withTimeout(Promise.resolve('ok'), 1000);
      expect(result).toBe('ok');
    });

    it('should reject after timeout', async () => {
      const slowPromise = new Promise((resolve) => setTimeout(() => resolve('ok'), 200));
      await expect(withTimeout(slowPromise, 50)).rejects.toThrow('Operation timed out');
    });

    it('should use custom error message', async () => {
      const slowPromise = new Promise((resolve) => setTimeout(() => resolve('ok'), 200));
      await expect(withTimeout(slowPromise, 50, 'Custom timeout')).rejects.toThrow('Custom timeout');
    });
  });

  describe('withRetry', () => {
    it('should resolve on first attempt', async () => {
      const result = await withRetry(async () => 'ok', 3);
      expect(result).toBe('ok');
    });

    it('should retry on failure', async () => {
      let attempts = 0;
      const flakyFn = async () => {
        attempts++;
        if (attempts < 3) throw new Error('Temporary failure');
        return 'success';
      };
      const result = await withRetry(flakyFn, 3, 10);
      expect(result).toBe('success');
      expect(attempts).toBe(3);
    });

    it('should throw after max retries', async () => {
      const alwaysFail = async () => {
        throw new Error('Permanent failure');
      };
      await expect(withRetry(alwaysFail, 2, 10)).rejects.toThrow('Permanent failure');
    });
  });
});
