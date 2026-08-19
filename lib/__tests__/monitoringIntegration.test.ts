import { describe, it, expect, beforeEach } from 'vitest';
import { recordRequest, getMetrics, resetMetrics, getSlowRequests, getErrorRate } from '../performance/monitoring';
import { MemoryCache } from '../cache/memory';

describe('Integration: Monitoring + Caching', () => {
  beforeEach(() => {
    resetMetrics();
  });

  it('should track requests and calculate metrics', () => {
    for (let i = 0; i < 100; i++) {
      const status = i % 10 === 0 ? 500 : 200;
      const duration = Math.random() * 1000;
      recordRequest('/api/students', 'GET', status, duration);
    }

    const metrics = getMetrics();
    expect(metrics.requestCount).toBe(100);
    expect(metrics.errorCount).toBeGreaterThan(0);
    expect(metrics.averageResponseTime).toBeGreaterThan(0);
    expect(metrics.memoryUsage.heapUsed).toBeGreaterThan(0);
  });

  it('should identify slow requests', () => {
    recordRequest('/api/fast', 'GET', 200, 10);
    recordRequest('/api/slow', 'GET', 200, 2000);
    recordRequest('/api/slower', 'GET', 200, 5000);

    const slow = getSlowRequests(1000);
    expect(slow.length).toBeGreaterThanOrEqual(2);
  });

  it('should calculate error rate correctly', () => {
    recordRequest('/api/students', 'GET', 200, 50);
    recordRequest('/api/students', 'GET', 200, 50);
    recordRequest('/api/students', 'GET', 500, 50);
    recordRequest('/api/students', 'GET', 500, 50);

    expect(getErrorRate()).toBeCloseTo(0.5, 1);
  });

  it('should cache metrics for performance', () => {
    const cache = new MemoryCache(1000);

    for (let i = 0; i < 50; i++) {
      recordRequest('/api/students', 'GET', 200, Math.random() * 100);
    }

    const metrics = getMetrics();
    cache.set('metrics', metrics);

    const cached = cache.get<typeof metrics>('metrics');
    expect(cached).not.toBeNull();
    expect(cached!.requestCount).toBe(50);
  });
});
