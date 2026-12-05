'use client';

import {
  Button as AriaButton,
  Text,
  UNSTABLE_Toast as AriaToast,
  UNSTABLE_ToastContent as AriaToastContent,
  UNSTABLE_ToastQueue as AriaToastQueue,
  UNSTABLE_ToastRegion as AriaToastRegion,
} from 'react-aria-components';
import { CloseIcon } from '../icons';
import styles from './Toast.module.css';

export interface ToastMessage {
  title: string;
  tone?: 'success' | 'error';
  description?: string;
  action?: { label: string; onAction: () => void };
}

export type ToastQueue = AriaToastQueue<ToastMessage>;

// Toasts stay until closed: PRD section 12 asks for no time limits. React Aria's toast is still
// marked unstable, so it is only used through this file.
// The same message twice in a row shows once, so a failure repeating never stacks up toasts.
export function createToastQueue(): ToastQueue {
  const queue = new AriaToastQueue<ToastMessage>({ maxVisibleToasts: 3 });
  const add = queue.add.bind(queue);
  queue.add = (content, options) => {
    const same = queue.visibleToasts.find(
      ({ content: shown }) =>
        shown.title === content.title && shown.description === content.description,
    );
    return same ? same.key : add(content, options);
  };
  return queue;
}

export function ToastRegion({ queue, look }: { queue: ToastQueue; look?: 'quiet' }) {
  return (
    <AriaToastRegion queue={queue} className={styles.region} data-look={look}>
      {({ toast }) => (
        <AriaToast toast={toast} className={styles.toast} data-tone={toast.content.tone}>
          <AriaToastContent className={styles.content}>
            <Text slot="title" className={styles.title}>
              {toast.content.title}
            </Text>
            {toast.content.description && (
              <Text slot="description" className={styles.description}>
                {toast.content.description}
              </Text>
            )}
          </AriaToastContent>
          {toast.content.action && (
            <AriaButton
              className={styles.action}
              onPress={() => {
                toast.content.action?.onAction();
                queue.close(toast.key);
              }}
            >
              {toast.content.action.label}
            </AriaButton>
          )}
          <AriaButton slot="close" className={styles.close} aria-label="Close">
            <CloseIcon />
          </AriaButton>
        </AriaToast>
      )}
    </AriaToastRegion>
  );
}
