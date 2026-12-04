import 'server-only';
import { revalidatePath } from 'next/cache';
import type { FormResult } from './result';

// The action worked: the pages it changed are drawn again from fresh data.
export function saved(message: string, changed: string[] = [], go?: string): FormResult {
  for (const path of changed) revalidatePath(path);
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
