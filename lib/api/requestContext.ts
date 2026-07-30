export interface RequestContext {
  requestId: string;
  startTime: number;
  path: string;
  method: string;
}

export function createRequestContext(
  path: string,
  method: string,
): RequestContext {
  return {
    requestId: generateRequestId(),
    startTime: performance.now(),
    path,
    method,
  };
}

export function getRequestDuration(ctx: RequestContext): number {
  return performance.now() - ctx.startTime;
}

function generateRequestId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${timestamp}-${random}`;
}

export interface ApiLogEntry {
  requestId: string;
  method: string;
  path: string;
  statusCode: number;
  duration: number;
  ip?: string;
  userId?: string;
  schoolId?: string;
  timestamp: string;
}

const logBuffer: ApiLogEntry[] = [];
const MAX_BUFFER = 500;

export function logRequest(entry: ApiLogEntry): void {
  logBuffer.push(entry);
  if (logBuffer.length > MAX_BUFFER) {
    logBuffer.splice(0, logBuffer.length - MAX_BUFFER);
  }

  if (entry.statusCode >= 500) {
    console.error(`[API] ${entry.method} ${entry.path} ${entry.statusCode} ${entry.duration.toFixed(0)}ms [${entry.requestId}]`);
  } else if (entry.duration > 1000) {
    console.warn(`[API] ${entry.method} ${entry.path} ${entry.statusCode} ${entry.duration.toFixed(0)}ms [${entry.requestId}]`);
  }
}

export function getRecentLogs(limit: number = 50): ApiLogEntry[] {
  return logBuffer.slice(-limit);
}
