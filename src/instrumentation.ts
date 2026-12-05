import type { Instrumentation } from 'next';

// Errors while drawing a page on the server go to the error log with their real message, which
// the browser only ever sees as a code.
export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  const api = process.env.API_URL;
  if (!api) return;
  const { message, digest, stack } = error as Error & { digest?: string };
  const path = request.path || '/';
  await fetch(new URL('/errors', api), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      area: 'server',
      page: path.slice(0, 500),
      message: (message || 'Unknown error').slice(0, 1000),
      detail: stack?.slice(0, 8000),
      ...(digest && { digest }),
    }),
  }).catch(() => undefined);
};
