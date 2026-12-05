'use server';

import { refused, saved, staffAction, staffApi, type FormResult } from '@/features/staff';

const STATUSES = ['new', 'fixed', 'ignored'] as const;
type Status = (typeof STATUSES)[number];

const SAID: Record<Status, string> = {
  fixed: 'Marked as fixed. It opens again if it comes back.',
  ignored: 'Ignored. It stays out of the New list.',
  new: 'Opened again.',
};

export const setErrorStatus = staffAction(
  'Changing a problem in the error log',
  async (_: FormResult | null, form: FormData) => {
    const id = String(form.get('id') ?? '');
    const status = STATUSES.find((each) => each === form.get('status'));
    if (!status) return refused('Choose what to do with this problem.');
    const note = String(form.get('note') ?? '').trim();
    const { error } = await (
      await staffApi()
    ).PATCH('/admin/errors/{id}', {
      params: { path: { id } },
      body: { status, ...(note && { note }) },
    });
    if (error) return refused('This problem could not be changed. It may have been cleared.');
    return saved(SAID[status], ['/admin/errors/', `/admin/errors/${id}/`, '/admin/']);
  },
);
