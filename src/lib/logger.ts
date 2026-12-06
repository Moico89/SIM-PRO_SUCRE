/**
 * Structured JSON logger for server actions, auth guards, and observability (Gate 4).
 */
export function logError(scope: string, err: unknown, meta: Record<string, unknown> = {}): void {
  const message = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? err.stack : undefined;
  console.error(
    JSON.stringify({
      level: 'error',
      scope,
      message,
      ...(stack ? { stack } : {}),
      ts: new Date().toISOString(),
      ...meta,
    })
  );
}

export function logInfo(scope: string, step: string, meta: Record<string, unknown> = {}): void {
  console.log(
    JSON.stringify({
      level: 'info',
      scope,
      step,
      ts: new Date().toISOString(),
      ...meta,
    })
  );
}
