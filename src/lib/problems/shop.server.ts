import 'server-only';
import { refresh } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { settle } from '../form-feedback.server';
import type { FeedbackForm } from '../form-feedback';
import { failureOf } from './guard.server';

// A shop action that can never throw into the page: anything unexpected comes back as a short
// message the form shows, and is logged. With a form name it also shows without JavaScript.
export function shopAction<Args extends unknown[], Result>(
  name: string,
  run: (...args: Args) => Promise<Result>,
  form?: FeedbackForm,
) {
  return async (...args: Args): Promise<Result> => {
    try {
      return await run(...args);
    } catch (error) {
      unstable_rethrow(error);
      const { message } = await failureOf('shop', name, error);
      if (form) await settle(form, { message });
      return { message, ok: false, added: false } as Result;
    }
  };
}

// The same for actions that finish by drawing the page again: the message shows by the form.
export function shopStep<Args extends unknown[]>(
  name: string,
  form: FeedbackForm,
  run: (...args: Args) => Promise<void>,
) {
  return async (...args: Args): Promise<void> => {
    try {
      await run(...args);
    } catch (error) {
      unstable_rethrow(error);
      const { message } = await failureOf('shop', name, error);
      await settle(form, { message });
      refresh();
    }
  };
}
