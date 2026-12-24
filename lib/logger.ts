import * as Sentry from '@sentry/nextjs';

type LogLevel = 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  module: string;
  message: string;
  error?: { message: string; stack?: string };
  details?: Record<string, unknown>;
}

const LOG_LEVELS: Record<LogLevel, number> = { info: 0, warn: 1, error: 2 };
const CURRENT_LEVEL: LogLevel = (process.env.LOG_LEVEL as LogLevel) || 'info';

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[CURRENT_LEVEL];
}

// Remote log transport — sends logs to an external service via HTTP POST
// Compatible with Axiom, Datadog (via proxy), Loki (via webhook), etc.
const LOG_WEBHOOK_URL = process.env.LOG_WEBHOOK_URL;
const LOG_WEBHOOK_TOKEN = process.env.LOG_WEBHOOK_TOKEN;

const webhookBuffer: LogEntry[] = [];
let flushTimer: ReturnType<typeof setInterval> | null = null;

function flushBuffer(): void {
  if (webhookBuffer.length === 0) return;

  const batch = webhookBuffer.splice(0);
  const payload = JSON.stringify({ logs: batch });

  fetch(LOG_WEBHOOK_URL!, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(LOG_WEBHOOK_TOKEN ? { Authorization: `Bearer ${LOG_WEBHOOK_TOKEN}` } : {}),
    },
    body: payload,
    signal: AbortSignal.timeout(5000),
  }).catch(() => {
    // Silently drop — don't let log shipping break the app
  });
}

function scheduleFlush(): void {
  if (flushTimer) return;
  flushTimer = setInterval(() => {
    flushBuffer();
  }, 10_000);
}

function sendToWebhook(entry: LogEntry): void {
  if (!LOG_WEBHOOK_URL) return;

  webhookBuffer.push(entry);

  // Flush immediately on errors, batch everything else
  if (entry.level === 'error') {
    flushBuffer();
  } else {
    scheduleFlush();
  }
}

function log(level: LogLevel, module: string, message: string, ...args: unknown[]): void {
  if (!shouldLog(level)) return;

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    module,
    message,
  };

  for (const arg of args) {
    if (arg instanceof Error) {
      entry.error = { message: arg.message, stack: arg.stack };
    } else if (typeof arg === 'object' && arg !== null) {
      entry.details = { ...entry.details, ...(arg as Record<string, unknown>) };
    }
  }

  // Console output
  const output = JSON.stringify(entry);
  if (level === 'error') {
    console.error(output);
  } else if (level === 'warn') {
    console.warn(output);
  } else {
    console.log(output);
  }

  // Remote transport
  sendToWebhook(entry);

  // Sentry error reporting
  if (level === 'error' && process.env.SENTRY_DSN) {
    const errorArg = args.find((a) => a instanceof Error);
    const capture = async () => {
      let userId: string | undefined;
      let schoolId: string | undefined;
      if (process.env.NEXT_RUNTIME === 'nodejs') {
        try {
          const { getServerSession } = await import('next-auth');
          const { authOptions } = await import('@/lib/auth/authOptions');
          const session = await getServerSession(authOptions);
          userId = session?.user?.id;
          schoolId = session?.user?.schoolId;
        } catch {
          // No session available — skip attribution.
        }
      }
      const opts = {
        user: userId ? { id: userId } : undefined,
        tags: schoolId ? { schoolId } : undefined,
        extra: entry.details,
      };
      if (errorArg instanceof Error) {
        Sentry.captureException(errorArg, opts);
      } else {
        Sentry.captureMessage(message, { level: 'error', ...opts });
      }
    };
    void capture();
  }
}

export const logger = {
  info: (module: string, message: string, ...args: unknown[]) => log('info', module, message, ...args),
  warn: (module: string, message: string, ...args: unknown[]) => log('warn', module, message, ...args),
  error: (module: string, message: string, ...args: unknown[]) => log('error', module, message, ...args),
};
