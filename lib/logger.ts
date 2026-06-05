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

  const output = JSON.stringify(entry);
  if (level === 'error') {
    console.error(output);
  } else if (level === 'warn') {
    console.warn(output);
  } else {
    console.log(output);
  }
}

export const logger = {
  info: (module: string, message: string, ...args: unknown[]) => log('info', module, message, ...args),
  warn: (module: string, message: string, ...args: unknown[]) => log('warn', module, message, ...args),
  error: (module: string, message: string, ...args: unknown[]) => log('error', module, message, ...args),
};
