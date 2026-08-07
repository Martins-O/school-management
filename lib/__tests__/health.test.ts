import { describe, it, expect } from 'vitest';
import { runHealthChecks } from '../../lib/performance/health';

describe('Health Check Utility', () => {
  it('should return healthy status', async () => {
    const result = await runHealthChecks();
    expect(result.status).toMatch(/healthy|degraded/);
    expect(result.checks).toBeInstanceOf(Array);
    expect(result.checks.length).toBeGreaterThan(0);
    expect(result.timestamp).toBeDefined();
  });

  it('should include memory check', async () => {
    const result = await runHealthChecks();
    const memoryCheck = result.checks.find((c) => c.name === 'memory');
    expect(memoryCheck).toBeDefined();
    expect(memoryCheck!.status).toMatch(/pass|warn/);
  });

  it('should include event loop check', async () => {
    const result = await runHealthChecks();
    const eventLoopCheck = result.checks.find((c) => c.name === 'eventLoop');
    expect(eventLoopCheck).toBeDefined();
  });

  it('should include uptime check', async () => {
    const result = await runHealthChecks();
    const uptimeCheck = result.checks.find((c) => c.name === 'uptime');
    expect(uptimeCheck).toBeDefined();
  });

  it('should return ISO timestamp', async () => {
    const result = await runHealthChecks();
    expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
