import { describe, it, expect, beforeEach } from 'vitest';
import { recordRequest, getMetrics, getSlowRequests, getErrorRate, resetMetrics } from '../lib/performance/monitoring';

describe('Performance Monitoring', () => {
  beforeEach(() => {
    resetMetrics();
  });

  it('should record requests', () => {
    recordRequest('/api/students', 'GET', 200, 50);
    recordRequest('/api/grades', 'POST', 201, 100);
    const metrics = getMetrics();
    expect(metrics.requestCount).toBe(2);
  });

  it('should track errors', () => {
    recordRequest('/api/students', 'GET', 200, 50);
    recordRequest('/api/students', 'GET', 500, 200);
    const metrics = getMetrics();
    expect(metrics.errorCount).toBe(1);
  });

  it('should calculate average response time', () => {
    recordRequest('/api/students', 'GET', 200, 100);
    recordRequest('/api/students', 'GET', 200, 200);
    const metrics = getMetrics();
    expect(metrics.averageResponseTime).toBe(150);
  });

  it('should calculate p95 response time', () => {
    for (let i = 0; i < 100; i++) {
      recordRequest('/api/students', 'GET', 200, i);
    }
    const metrics = getMetrics();
    expect(metrics.p95ResponseTime).toBeGreaterThanOrEqual(94);
  });

  it('should track slow requests', () => {
    recordRequest('/api/slow', 'GET', 200, 50);
    recordRequest('/api/slow', 'GET', 200, 2000);
    recordRequest('/api/slow', 'GET', 200, 3000);
    const slow = getSlowRequests(1000);
    expect(slow).toHaveLength(2);
  });

  it('should calculate error rate', () => {
    recordRequest('/api/students', 'GET', 200, 50);
    recordRequest('/api/students', 'GET', 200, 50);
    recordRequest('/api/students', 'GET', 500, 50);
    expect(getErrorRate()).toBeCloseTo(0.33, 1);
  });

  it('should return zero error rate when no requests', () => {
    expect(getErrorRate()).toBe(0);
  });

  it('should reset metrics', () => {
    recordRequest('/api/students', 'GET', 200, 50);
    resetMetrics();
    const metrics = getMetrics();
    expect(metrics.requestCount).toBe(0);
  });

  it('should include memory usage', () => {
    const metrics = getMetrics();
    expect(metrics.memoryUsage).toBeDefined();
    expect(metrics.memoryUsage.heapUsed).toBeGreaterThan(0);
  });
});
