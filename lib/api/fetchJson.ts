import { ApiError } from '@/lib/api/httpError';

export { ApiError };

export interface ApiRequestContext {
  unreadableMessage: string | ((status: number) => string);
  fallbackMessage: (status: number) => string;
  hints: { 401?: string; 403?: string; 429?: string; default: string };
  unreadableHint?: string;
  networkMessage?: string | ((err: unknown) => string);
  networkHint?: string;
}

function interpolate(template: string, status: number): string {
  return template.replace(/\{status\}/g, String(status));
}

export async function requestJson<T = unknown>(
  url: string,
  init: RequestInit | undefined,
  ctx: ApiRequestContext
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    const message =
      typeof ctx.networkMessage === 'function'
        ? ctx.networkMessage(err)
        : ctx.networkMessage
          ? interpolate(ctx.networkMessage, 0)
          : `Could not reach the server. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim();
    throw new ApiError(message, 0, ctx.networkHint ?? 'Check your internet connection, then try again.');
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  const unreadableMessage =
    typeof ctx.unreadableMessage === 'function'
      ? ctx.unreadableMessage(res.status)
      : interpolate(ctx.unreadableMessage, res.status);

  if (!json) {
    throw new ApiError(unreadableMessage, res.status, ctx.unreadableHint ?? ctx.hints.default);
  }

  const envelope = json as { success?: boolean; error?: string; data?: unknown };
  if (!res.ok || !envelope.success) {
    const hint =
      res.status === 401
        ? (ctx.hints[401] ?? ctx.hints.default)
        : res.status === 403
          ? (ctx.hints[403] ?? ctx.hints.default)
          : res.status === 429
            ? (ctx.hints[429] ?? ctx.hints.default)
            : ctx.hints.default;
    throw new ApiError(envelope.error || ctx.fallbackMessage(res.status), res.status, hint);
  }

  return (envelope.data ?? envelope) as T;
}
