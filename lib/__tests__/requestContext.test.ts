import { describe, it, expect } from 'vitest';
import { createRequestContext, getRequestDuration, logRequest, getRecentLogs } from '../lib/api/requestContext';

describe('Request Context', () => {
  it('should create a request context with unique ID', () => {
    const ctx = createRequestContext('/api/students', 'GET');
    expect(ctx.requestId).toBeTruthy();
    expect(ctx.path).toBe('/api/students');
    expect(ctx.method).toBe('GET');
    expect(ctx.startTime).toBeGreaterThan(0);
  });

  it('should calculate duration', () => {
    const ctx = createRequestContext('/api/students', 'GET');
    const duration = getRequestDuration(ctx);
    expect(duration).toBeGreaterThanOrEqual(0);
  });

  it('should generate unique request IDs', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const ctx = createRequestContext('/api/test', 'GET');
      ids.add(ctx.requestId);
    }
    expect(ids.size).toBe(100);
  });
});

describe('Request Logging', () => {
  it('should log requests', () => {
    logRequest({
      requestId: 'test-1',
      method: 'GET',
      path: '/api/students',
      statusCode: 200,
      duration: 50,
      timestamp: new Date().toISOString(),
    });
    const logs = getRecentLogs();
    expect(logs.length).toBeGreaterThan(0);
  });

  it('should retrieve recent logs', () => {
    const logs = getRecentLogs(10);
    expect(logs.length).toBeLessThanOrEqual(10);
  });
});
