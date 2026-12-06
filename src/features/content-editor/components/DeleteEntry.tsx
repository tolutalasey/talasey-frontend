'use client';

import { useState } from 'react';
import { staffStyles as styles, TrashIcon } from '@/features/staff/client';

interface Props {
  title: string;
  live: boolean;
}

// Delete asks once more, saying what happens, before the form is sent with intent=delete.
export function DeleteEntry({ title, live }: Props) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className={styles.dangerButton} onClick={() => setAsking(true)}>
        <TrashIcon />
        Delete
      </button>
    );
  }
  return (
    <div className={styles.stack} role="group" aria-label={`Delete ${title}?`}>
      <p className={styles.small}>
        <strong>Delete {title}?</strong>{' '}
        {live
          ? 'It comes off the site straight away. You can bring it back from the change log.'
          : 'The draft goes. You can bring it back from the change log.'}
      </p>
      <button type="submit" name="intent" value="delete" className={styles.dangerButton}>
        <TrashIcon />
        Yes, delete it
      </button>
      <button type="button" className={styles.linkButton} onClick={() => setAsking(false)}>
        Keep it
      </button>
    </div>
  );
}
