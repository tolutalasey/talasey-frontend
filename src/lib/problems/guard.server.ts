import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { ApiError } from '@/api-client';
import { logProblem } from './log.server';
import { newRequestId, referenceOf, sentence, wordingFor } from './wording';

export interface Failure {
  // What to tell the person, ready to show.
  message: string;
  // A short code for staff to quote, when the failure was ours.
  reference?: string;
}

// True when the failure is ours (the server or the connection), not something the person can fix.
const ours = (error: unknown) =>
  !(error instanceof ApiError) || error.status >= 500 || error.status === 0;

// Turns anything an action throws into a calm message, and logs the failures that are ours.
export async function failureOf(
  area: 'shop' | 'admin',
  name: string,
  error: unknown,
  token?: string,
): Promise<Failure> {
  if (!ours(error)) return { message: (error as ApiError).message };
  const requestId = (error instanceof ApiError && error.requestId) || newRequestId();
  await logProblem(
    {
      area,
      message: `${name} failed: ${error instanceof Error ? error.message : String(error)}`,
      detail: error instanceof Error ? error.stack : undefined,
      requestId,
    },
    token,
  );
  const status = error instanceof ApiError ? error.status : 500;
  return { message: sentence(wordingFor(status)), reference: referenceOf(requestId) };
}

// Wraps a server action so it can never throw into the page. Redirects and not-found still work.
export function guarded<Args extends unknown[], Result>(
  area: 'shop' | 'admin',
  name: string,
  run: (...args: Args) => Promise<Result>,
  failed: (failure: Failure, ...args: Args) => Result,
  // The signed-in member of staff's session, so the log shows who it was.
  token?: () => Promise<string | undefined>,
) {
  return async (...args: Args): Promise<Result> => {
    try {
      return await run(...args);
    } catch (error) {
      unstable_rethrow(error);
      return failed(await failureOf(area, name, error, await token?.()), ...args);
    }
  };
}
