export interface HealthCheckResult {
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: {
    name: string;
    status: 'pass' | 'fail' | 'warn';
    message?: string;
    duration: number;
  }[];
  timestamp: string;
}

export async function runHealthChecks(): Promise<HealthCheckResult> {
  const checks: HealthCheckResult['checks'] = [];

  checks.push(await checkMemory());
  checks.push(await checkEventLoop());
  checks.push(await checkUptime());

  const failures = checks.filter((c) => c.status === 'fail');
  const warnings = checks.filter((c) => c.status === 'warn');

  let status: HealthCheckResult['status'] = 'healthy';
  if (failures.length > 0) status = 'unhealthy';
  else if (warnings.length > 0) status = 'degraded';

  return { status, checks, timestamp: new Date().toISOString() };
}

async function checkMemory(): Promise<HealthCheckResult['checks'][0]> {
  const start = Date.now();
  const mem = process.memoryUsage();
  const heapUsedMB = mem.heapUsed / 1024 / 1024;
  const rssUsedMB = mem.rss / 1024 / 1024;

  const duration = Date.now() - start;

  if (heapUsedMB > 512) {
    return { name: 'memory', status: 'fail', message: `Heap usage ${heapUsedMB.toFixed(0)}MB exceeds 512MB`, duration };
  }
  if (heapUsedMB > 256) {
    return { name: 'memory', status: 'warn', message: `Heap usage ${heapUsedMB.toFixed(0)}MB`, duration };
  }
  return { name: 'memory', status: 'pass', message: `Heap: ${heapUsedMB.toFixed(0)}MB, RSS: ${rssUsedMB.toFixed(0)}MB`, duration };
}

async function checkEventLoop(): Promise<HealthCheckResult['checks'][0]> {
  const start = Date.now();
  await new Promise((r) => setImmediate(r));
  const lag = Date.now() - start;

  if (lag > 100) {
    return { name: 'eventLoop', status: 'fail', message: `Event loop lag ${lag}ms`, duration: lag };
  }
  if (lag > 50) {
    return { name: 'eventLoop', status: 'warn', message: `Event loop lag ${lag}ms`, duration: lag };
  }
  return { name: 'eventLoop', status: 'pass', message: `${lag}ms`, duration: lag };
}

async function checkUptime(): Promise<HealthCheckResult['checks'][0]> {
  const start = Date.now();
  const uptimeSeconds = process.uptime();
  const duration = Date.now() - start;

  if (uptimeSeconds < 10) {
    return { name: 'uptime', status: 'warn', message: `Only ${uptimeSeconds.toFixed(0)}s uptime`, duration };
  }
  return { name: 'uptime', status: 'pass', message: `${(uptimeSeconds / 3600).toFixed(1)}h`, duration };
}
