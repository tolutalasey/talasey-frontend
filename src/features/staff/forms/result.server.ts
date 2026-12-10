import 'server-only';
import { refresh, revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { failureOf, guarded, type Failure } from '@/lib/problems/guard.server';
import { cameFrom } from '@/lib/problems/log.server';
import { failed } from '../feedback';
import { sessionToken } from '../session.server';
import type { FormResult } from './result';

// The action worked: the pages it changed are drawn again from fresh data, and the page it was
// sent from comes back in the same reply, so the browser never has to ask for it again.
export function saved(message: string, changed: string[] = [], go?: string): FormResult {
  for (const path of changed) revalidatePath(path);
  if (changed.length === 0) refresh();
  return { ok: true, message, ...(go && { go }) };
}

// The action was refused. Problems tied to a field are shown on it as well as in the summary.
export function refused(problems: string | string[], fields?: Record<string, string>): FormResult {
  const list = (Array.isArray(problems) ? problems : [problems]).flatMap((each) =>
    each.split('\n').filter(Boolean),
  );
  return { ok: false, problems: list, ...(fields && { fields }) };
}

export const problemText = (error: unknown, fallback: string) => {
  const message = (error as { message?: unknown } | null | undefined)?.message;
  return Array.isArray(message)
    ? message.join('\n')
    : typeof message === 'string'
      ? message
      : fallback;
};

// A staff action that can never throw into the page: anything unexpected comes back as a
// refused result with a reference, and is logged.
export function staffAction<Args extends unknown[]>(
  name: string,
  run: (...args: Args) => Promise<FormResult>,
) {
  return guarded(
    'admin',
    name,
    run,
    ({ message, reference }: Failure, ..._: Args): FormResult => ({
      ok: false,
      problems: [message],
      ...(reference && { reference }),
    }),
    sessionToken,
  );
}

// The same for actions that finish by going to a page: anything unexpected goes back to the
// page it came from with a calm message and a reference, and is logged.
export function staffStep<Args extends unknown[]>(
  name: string,
  run: (...args: Args) => Promise<void>,
) {
  return async (...args: Args): Promise<void> => {
    try {
      await run(...args);
    } catch (error) {
      unstable_rethrow(error);
      const { message, reference } = await failureOf('admin', name, error, await sessionToken());
      failed(await cameFrom(), reference ? `${message} Ref ${reference}` : message);
    }
  };
}
