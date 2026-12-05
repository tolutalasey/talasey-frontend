'use client';

import { createToastQueue, ToastRegion } from './Toast';

const queue = createToastQueue();

// One place for the shop's own messages, such as a page that didn't load.
export const appToast = {
  failure: (title: string, description?: string, retry?: () => void) =>
    queue.add({
      title,
      description,
      tone: 'error',
      ...(retry && { action: { label: 'Try again', onAction: retry } }),
    }),
  notice: (title: string, description?: string) =>
    queue.add({ title, description, tone: 'success' }, { timeout: 5000 }),
  close: (key: string) => queue.close(key),
};

export function AppToasts() {
  return <ToastRegion queue={queue} />;
}
