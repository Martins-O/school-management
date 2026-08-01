import { describe, it, expect } from 'vitest';
import { getSystemMetrics, formatBytes, formatDuration, getUptimeFormatted } from '../lib/performance/system';

describe('System Metrics', () => {
  it('should return system metrics', () => {
    const metrics = getSystemMetrics();
    expect(metrics.uptime).toBeGreaterThan(0);
    expect(metrics.memory.heapUsed).toBeGreaterThan(0);
    expect(metrics.memory.heapTotal).toBeGreaterThan(0);
    expect(metrics.memory.rss).toBeGreaterThan(0);
    expect(metrics.timestamp).toBeGreaterThan(0);
  });

  it('should calculate CPU deltas', () => {
    const m1 = getSystemMetrics();
    const m2 = getSystemMetrics();
    expect(m2.cpu.user).toBeGreaterThanOrEqual(0);
    expect(m2.cpu.system).toBeGreaterThanOrEqual(0);
  });
});

describe('Format Utilities', () => {
  it('should format bytes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1048576)).toBe('1 MB');
    expect(formatBytes(1073741824)).toBe('1 GB');
  });

  it('should format duration', () => {
    expect(formatDuration(500)).toBe('500.0ms');
    expect(formatDuration(1500)).toBe('1.5s');
    expect(formatDuration(120000)).toBe('2.0m');
  });

  it('should format uptime', () => {
    const uptime = getUptimeFormatted();
    expect(uptime).toMatch(/\d+d \d+h \d+m/);
  });
});
