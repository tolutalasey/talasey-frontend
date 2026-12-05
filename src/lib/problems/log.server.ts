import 'server-only';
import { headers } from 'next/headers';
import { apiUrl } from '@/lib/commerce';

interface ServerProblem {
  area: 'shop' | 'admin' | 'server';
  message: string;
  detail?: string;
  requestId: string;
}

// The page an action was sent from, so a failure can go back to it.
export async function cameFrom(): Promise<string> {
  const referer = (await headers()).get('referer');
  if (!referer) return '/';
  try {
    const url = new URL(referer);
    return url.pathname + url.search;
  } catch {
    return '/';
  }
}

// Logs a problem from a server action, with the page it came from and who was signed in.
export async function logProblem(problem: ServerProblem, token?: string): Promise<void> {
  try {
    await fetch(new URL('/errors', apiUrl()), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({
        area: problem.area,
        page: (await cameFrom()).slice(0, 500),
        message: problem.message.slice(0, 1000),
        detail: problem.detail?.slice(0, 8000),
        requestId: problem.requestId,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // The log being unreachable must not turn into a second problem.
  }
}
