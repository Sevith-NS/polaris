// Every backend call goes through this app's own server (app/api/backend),
// which attaches the signed-in user's Clerk token. The API's real address is
// server-only (FLINT_API_URL) and never reaches the browser.
export const API_BASE = '/api/backend';

/**
 * User-facing copy for a failure that came without words of its own. Deliberately
 * generic: it names no host, port, or run command, since end users read it.
 */
const WENT_WRONG = 'Something went wrong on our side. Try again in a minute.';

const TOO_SLOW = 'That took too long. Check your connection and try again.';

/** A failed API call, carrying the server's safe message and reference id. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string = 'error',
    readonly ref?: string,
    readonly retryAfter?: number,
    /** The parts of the request the API couldn't read, such as "app.api_key". */
    readonly fields: string[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ErrorBody = { error?: string; code?: string; ref?: string; fields?: { field: string }[] };

/** The response when it is ok; otherwise the ApiError a person should see. */
async function send(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    if ((err as Error).name === 'TimeoutError') throw new ApiError(TOO_SLOW, 0, 'timeout');
    throw new ApiError('You appear to be offline. Check your connection and try again.', 0, 'offline');
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ErrorBody | null;
    const retry = Number(res.headers.get('retry-after')) || undefined;
    throw new ApiError(data?.error || WENT_WRONG, res.status, data?.code, data?.ref, retry, data?.fields?.map((f) => f.field));
  }
  return res;
}

async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const res = await send(method, path, body, signal);
  if (res.status === 204) return undefined as T;
  // An answer cut off half way is a failure, never an empty answer.
  return res.json().catch(() => { throw new ApiError(TOO_SLOW, 0, 'cut_off'); }) as Promise<T>;
}

export const apiGet = <T = unknown>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal);
export const apiPost = <T = unknown>(path: string, body: unknown) => request<T>('POST', path, body);
export const apiPatch = <T = unknown>(path: string, body: unknown) => request<T>('PATCH', path, body);
export const apiDelete = <T = unknown>(path: string, body?: unknown) => request<T>('DELETE', path, body);
/** A POST answered with Server-Sent Events: the open response, to read with readSseStream. */
export const apiStream = (path: string, body: unknown, signal?: AbortSignal) => send('POST', path, body, signal);

/** Message to show a person for any thrown value. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.ref ? `${err.message} Reference ${err.ref}.` : err.message;
  return WENT_WRONG;
}
