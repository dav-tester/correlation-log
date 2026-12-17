export interface LoggerOptions {
  level?: 'debug' | 'info' | 'warn' | 'error' | 'silent';
  base?: Record<string, unknown>;
  stream?: { write(chunk: string): unknown };
  timestamp?: boolean;
}

export interface Logger {
  debug(msg: unknown, fields?: Record<string, unknown>): void;
  info(msg: unknown, fields?: Record<string, unknown>): void;
  warn(msg: unknown, fields?: Record<string, unknown>): void;
  error(msg: unknown, fields?: Record<string, unknown>): void;
  child(bindings: Record<string, unknown>): Logger;
}

export declare const LEVELS: Record<string, number>;

export declare function createLogger(options?: LoggerOptions): Logger;
export declare function withRequestId<T>(id: string, fn: () => T): T;
export declare function requestId(): string | undefined;
export declare function requestIdMiddleware(
  header?: string,
): (req: any, res: any, next: () => void) => unknown;
export declare function getDefaults(): LoggerOptions;
