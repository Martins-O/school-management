import mongoose from 'mongoose';

export interface PerformanceMetrics {
  requestCount: number;
  errorCount: number;
  averageResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  activeConnections: number;
  memoryUsage: NodeJS.MemoryUsage;
}

interface RequestMetric {
  path: string;
  method: string;
  statusCode: number;
  duration: number;
  timestamp: number;
}

const MAX_METRICS = 10_000;
const metricsBuffer: RequestMetric[] = [];

export function recordRequest(path: string, method: string, statusCode: number, duration: number): void {
  metricsBuffer.push({ path, method, statusCode, duration, timestamp: Date.now() });

  if (metricsBuffer.length > MAX_METRICS) {
    metricsBuffer.splice(0, metricsBuffer.length - MAX_METRICS);
  }
}

export function getMetrics(): PerformanceMetrics {
  const durations = metricsBuffer.map((m) => m.duration).sort((a, b) => a - b);
  const errorCount = metricsBuffer.filter((m) => m.statusCode >= 400).length;

  return {
    requestCount: metricsBuffer.length,
    errorCount,
    averageResponseTime: durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0,
    p95ResponseTime: durations[Math.floor(durations.length * 0.95)] || 0,
    p99ResponseTime: durations[Math.floor(durations.length * 0.99)] || 0,
    activeConnections: 0,
    memoryUsage: process.memoryUsage(),
  };
}

export function getSlowRequests(thresholdMs = 1000): RequestMetric[] {
  return metricsBuffer.filter((m) => m.duration > thresholdMs).slice(-100);
}

export function getErrorRate(): number {
  if (metricsBuffer.length === 0) return 0;
  const errors = metricsBuffer.filter((m) => m.statusCode >= 500).length;
  return errors / metricsBuffer.length;
}

export function resetMetrics(): void {
  metricsBuffer.length = 0;
}

export async function getDbPerformanceStats(): Promise<{
  opcounters: Record<string, number>;
  connections: { current: number; available: number };
}> {
  try {
    const admin = mongoose.connection.db?.admin();
    if (!admin) return { opcounters: {}, connections: { current: 0, available: 0 } };

    const serverStatus = await admin.serverStatus();
    return {
      opcounters: (serverStatus as Record<string, unknown>).opcounters as Record<string, number> || {},
      connections: ((serverStatus as Record<string, unknown>).connections as { current: number; available: number }) || { current: 0, available: 0 },
    };
  } catch {
    return { opcounters: {}, connections: { current: 0, available: 0 } };
  }
}
