export type ApiErrorCode =
  | 'network'
  | 'timeout'
  | 'rate-limit'
  | 'server'
  | 'invalid-response';

export class ApiError extends Error {
  code: ApiErrorCode;
  status?: number;

  constructor(message: string, code: ApiErrorCode, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException
      ? error.name === 'AbortError'
      : error instanceof Error && error.name === 'AbortError'
  );
}

interface FetchOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

/**
 * Minimal JSON fetcher: one place for timeouts, abort propagation and
 * human-readable API failures. No retries — stale data is preserved by the
 * data hook instead, which keeps the request count predictable.
 */
export async function fetchJson<T>(url: string, options: FetchOptions = {}): Promise<T> {
  const { signal, timeoutMs = 15000 } = options;
  const controller = new AbortController();
  let timedOut = false;

  const timeout = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', forwardAbort);
  }

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (response.status === 429) {
      throw new ApiError(
        'The air quality service is rate limiting requests. Please wait a moment and try again.',
        'rate-limit',
        429,
      );
    }

    if (!response.ok) {
      throw new ApiError(
        `The environmental data service responded with an error (${response.status}).`,
        'server',
        response.status,
      );
    }

    const text = await response.text();
    if (!text.trim()) {
      throw new ApiError('The environmental data service returned an empty response.', 'invalid-response');
    }

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ApiError('The environmental data service returned malformed data.', 'invalid-response');
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (isAbortError(error)) {
      if (timedOut) {
        throw new ApiError('The request timed out. Check your connection and try again.', 'timeout');
      }
      throw error;
    }
    throw new ApiError(
      'Could not reach the environmental data service. Check your internet connection.',
      'network',
    );
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', forwardAbort);
  }
}
