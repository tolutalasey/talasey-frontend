'use client';

import { ErrorCatcher } from '@/lib/problems/ErrorCatcher';
import { createToastQueue, ToastRegion } from '@/ui/Toast/Toast';

const queue = createToastQueue();

const SUCCESS_MS = 6000;
const failures = new Set<string>();

// Results of staff actions. Success hides after a few seconds, as the page shows it too;
// failures and anything with an action stay until closed.
export const toast = {
  success: (title: string, description?: string) => {
    for (const key of failures) queue.close(key);
    failures.clear();
    return queue.add({ title, description, tone: 'success' }, { timeout: SUCCESS_MS });
  },
  failure: (title: string, description?: string, retry?: () => void) => {
    const key = queue.add(
      {
        title,
        description,
        tone: 'error',
        ...(retry && { action: { label: 'Try again', onAction: retry } }),
      },
      { onClose: () => failures.delete(key) },
    );
    failures.add(key);
    return key;
  },
  close: (key: string) => queue.close(key),
  undo: (title: string, onUndo: () => void) =>
    queue.add({ title, tone: 'success', action: { label: 'Undo', onAction: onUndo } }),
};

export function StaffToasts() {
  return (
    <>
      <ToastRegion queue={queue} look="quiet" />
      <ErrorCatcher
        area="admin"
        failed={toast.failure}
        notice={toast.success}
        close={toast.close}
        withReference
      />
    </>
  );
}
