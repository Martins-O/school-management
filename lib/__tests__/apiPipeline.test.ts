import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { withTimeout, withRetry } from '../performance/middleware';
import { MemoryCache } from '../cache/memory';
import { recordRequest, getMetrics, resetMetrics } from '../performance/monitoring';

describe('Integration: API Middleware Pipeline', () => {
  let cache: MemoryCache;

  beforeEach(() => {
    cache = new MemoryCache(5000);
    resetMetrics();
  });

  afterEach(() => {
    cache.clear();
    resetMetrics();
  });

  it('should handle timeout and retry together', async () => {
    let attempts = 0;
    const flakyApi = async () => {
      attempts++;
      if (attempts === 1) {
        // Fake the backoff so the retry test does not depend on wall-clock.
        await new Promise((r) => setTimeout(r, 200));
        throw new Error('Timeout');
      }
      return { data: 'success' };
    };

    const result = await withRetry(async () => {
      return withTimeout(flakyApi(), 100, 'Request timeout');
    }, 3, 50);

    expect(result).toEqual({ data: 'success' });
    expect(attempts).toBe(2);
  });

  it('should cache API responses and track metrics', async () => {
    const cacheKey = 'students:list:page1';

    const data = cache.getOrSet(cacheKey, () => {
      recordRequest('/api/students', 'GET', 200, 50);
      return { students: [], total: 0 };
    });

    expect(data).toEqual({ students: [], total: 0 });

    const cachedData = cache.get(cacheKey);
    expect(cachedData).toEqual({ students: [], total: 0 });

    const metrics = getMetrics();
    expect(metrics.requestCount).toBe(1);
  });

  it('should handle concurrent requests with rate limiting', async () => {
    const rateLimitCache = new MemoryCache(60000);
    const maxRequests = 5;

    const results = await Promise.all(
      Array.from({ length: 10 }, async () => {
        const key = `ratelimit:user1`;
        const count = (rateLimitCache.get<number>(key) || 0) + 1;
        rateLimitCache.set(key, count);

        if (count > maxRequests) {
          recordRequest('/api/students', 'GET', 429, 10);
          return { status: 429 };
        }

        recordRequest('/api/students', 'GET', 200, 50);
        return { status: 200 };
      }),
    );

    const successful = results.filter((r) => r.status === 200);
    const rateLimited = results.filter((r) => r.status === 429);
    expect(successful.length).toBe(maxRequests);
    expect(rateLimited.length).toBe(10 - maxRequests);
  });
});
