import 'server-only';
import { logProblem } from './log.server';
import { newRequestId } from './wording';

// For the extras on a page, such as related products: if one fails the page still shows
// without it, and the problem is logged.
export async function optional<T>(label: string, work: Promise<T>, fallback: T): Promise<T> {
  try {
    return await work;
  } catch (error) {
    await logProblem({
      area: 'shop',
      message: `${label} didn't load: ${error instanceof Error ? error.message : String(error)}`,
      detail: error instanceof Error ? error.stack : undefined,
      requestId: newRequestId(),
    });
    return fallback;
  }
}
