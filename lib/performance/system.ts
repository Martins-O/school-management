export interface CpuSnapshot {
  user: number;
  system: number;
}

export interface MemorySnapshot {
  heapUsed: number;
  heapTotal: number;
  rss: number;
  external: number;
}

export interface SystemMetrics {
  uptime: number;
  cpu: CpuSnapshot;
  memory: MemorySnapshot;
  eventLoopLag: number;
  activeHandles: number;
  activeRequests: number;
  timestamp: number;
}

let previousCpuUsage: CpuSnapshot | null = null;

export function getSystemMetrics(): SystemMetrics {
  const cpuUsage = process.cpuUsage();
  const mem = process.memoryUsage();

  const currentCpu: CpuSnapshot = {
    user: cpuUsage.user,
    system: cpuUsage.system,
  };

  const cpuDelta = previousCpuUsage
    ? {
        user: currentCpu.user - previousCpuUsage.user,
        system: currentCpu.system - previousCpuUsage.system,
      }
    : { user: 0, system: 0 };

  previousCpuUsage = currentCpu;

  return {
    uptime: process.uptime(),
    cpu: cpuDelta,
    memory: {
      heapUsed: mem.heapUsed,
      heapTotal: mem.heapTotal,
      rss: mem.rss,
      external: mem.external,
    },
    eventLoopLag: 0,
    activeHandles: typeof (process as unknown as Record<string, unknown>)._getActiveHandles === 'function'
      ? (process as unknown as { _getActiveHandles: () => number })._getActiveHandles()
      : 0,
    activeRequests: typeof (process as unknown as Record<string, unknown>)._getActiveRequests === 'function'
      ? (process as unknown as { _getActiveRequests: () => number })._getActiveRequests()
      : 0,
    timestamp: Date.now(),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms.toFixed(1)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

export function getUptimeFormatted(): string {
  const seconds = Math.floor(process.uptime());
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
}
