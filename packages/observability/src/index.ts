// Structured JSON logging with request correlation (docs/16 section 6).
// One line per event, so logs can be shipped to any collector without parsing.

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export interface LogContext {
  request_id?: string;
  business_id?: string;
  actor_id?: string;
  [key: string]: unknown;
}

export interface Logger {
  debug(message: string, fields?: Record<string, unknown>): void;
  info(message: string, fields?: Record<string, unknown>): void;
  warn(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
  child(context: LogContext): Logger;
}

export interface LoggerOptions {
  level?: LogLevel;
  service?: string;
  write?: (line: string) => void;
  now?: () => Date;
}

/** Keys whose values are never written to logs, wherever they appear. */
const REDACTED_KEYS = /pass(word)?|secret|token|authorization|cookie|api[_-]?key|service[_-]?role|otp|card/i;

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== 'object') return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key,
      REDACTED_KEYS.test(key) ? '[redacted]' : redact(inner, depth + 1),
    ]),
  );
}

export function createLogger(options: LoggerOptions = {}, context: LogContext = {}): Logger {
  const minimum = LEVEL_ORDER[options.level ?? 'info'];
  const write = options.write ?? ((line: string) => process.stdout.write(`${line}\n`));
  const now = options.now ?? (() => new Date());

  const log = (level: LogLevel, message: string, fields?: Record<string, unknown>) => {
    if (LEVEL_ORDER[level] < minimum) return;
    const entry = redact({
      time: now().toISOString(),
      level,
      service: options.service,
      message,
      ...context,
      ...fields,
    });
    write(JSON.stringify(entry));
  };

  return {
    debug: (message, fields) => log('debug', message, fields),
    info: (message, fields) => log('info', message, fields),
    warn: (message, fields) => log('warn', message, fields),
    error: (message, fields) => log('error', message, fields),
    child: (extra) => createLogger(options, { ...context, ...extra }),
  };
}

/** A request id from a trusted upstream header, or a new one. */
export function requestIdFrom(headerValue: string | null | undefined): string {
  if (headerValue && /^[A-Za-z0-9._-]{8,128}$/.test(headerValue)) return headerValue;
  return crypto.randomUUID();
}
