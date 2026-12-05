import createClient from 'openapi-fetch';
import { newRequestId, sentence, wordingFor } from '@/lib/problems/wording';
import type { paths } from './schema';

export interface ApiClientOptions {
  baseUrl: string;
  // A staff session token, for the admin and content routes.
  token?: string;
  fetch?: typeof fetch;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly requestId: string | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const REQUEST_ID = 'x-request-id';
const TIMEOUT_MS = 15_000;
const FILE_TIMEOUT_MS = 120_000;

const isRead = (method: string) => method === 'GET' || method === 'HEAD';

// Every call carries an ID the API logs it under, gives up after 15 seconds instead of
// hanging, and a read that lost the connection is tried once more.
function reliable(send: typeof fetch): typeof fetch {
  return async (input, init) => {
    const request = new Request(input, init);
    const requestId = request.headers.get(REQUEST_ID) ?? newRequestId();
    request.headers.set(REQUEST_ID, requestId);
    const timeout = request.headers.get('content-type')?.startsWith('multipart/')
      ? FILE_TIMEOUT_MS
      : TIMEOUT_MS;
    const attempt = () =>
      send(request.clone(), {
        ...init,
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(timeout)]),
      });
    try {
      return await attempt();
    } catch (error) {
      if ((error as Error).name === 'TimeoutError') {
        throw new ApiError(sentence(wordingFor(504)), 504, requestId);
      }
      if ((error as Error).name === 'AbortError') throw error;
      if (isRead(request.method)) {
        try {
          return await attempt();
        } catch {
          // Falls through to the same answer as the first failure.
        }
      }
      // On the server a lost connection means the API is down, which is ours to fix.
      const said = typeof window === 'undefined' ? wordingFor(503) : wordingFor(0);
      throw new ApiError(sentence(said), 0, requestId);
    }
  };
}

export function createApiClient({
  baseUrl,
  token,
  fetch: send = globalThis.fetch,
}: ApiClientOptions) {
  return createClient<paths>({
    baseUrl,
    fetch: reliable((input, init) => send(input, init)),
    ...(token && { headers: { authorization: `Bearer ${token}` } }),
  });
}

export type ApiClient = ReturnType<typeof createApiClient>;

function messageOf(error: unknown, status: number): string {
  if (status >= 500 || status === 429) return sentence(wordingFor(status));
  const message = (error as { message?: unknown } | undefined)?.message;
  if (Array.isArray(message)) return message.join('\n');
  return typeof message === 'string' ? message : sentence(wordingFor(status));
}

// Turns an openapi-fetch result into its data, or throws ApiError with the API's message.
export async function unwrap<T>(
  call: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await call;
  if (error !== undefined || !response.ok)
    throw new ApiError(
      messageOf(error, response.status),
      response.status,
      response.headers.get(REQUEST_ID),
    );
  return data as T;
}

// The same, but a 404 becomes null.
export async function unwrapOrNull<T>(
  call: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T | null> {
  try {
    return await unwrap(call);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
