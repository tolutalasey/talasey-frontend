'use client';

import { useEffect, useState } from 'react';
import { StaffForm } from '@/features/staff/client';
import { moveMedia } from '../actions';
import type { FolderChoice } from '../folders';
import { SELECTION_FORM } from '../types';
import styles from './MediaLibrary.module.css';

interface Props {
  folders: FolderChoice[];
  currentFolder?: string;
}

const ticks = () =>
  Array.from(
    document.querySelectorAll<HTMLInputElement>(`input[form="${SELECTION_FORM}"][name="ids"]`),
  );

// Appears once files are ticked, and moves them all into one folder.
export function SelectionBar({ folders, currentFolder }: Props) {
  const [chosen, setChosen] = useState(0);

  useEffect(() => {
    const count = () => setChosen(ticks().filter((tick) => tick.checked).length);
    document.addEventListener('change', count);
    count();
    return () => document.removeEventListener('change', count);
  }, []);

  const tickAll = (checked: boolean) => {
    for (const tick of ticks()) tick.checked = checked;
    setChosen(checked ? ticks().length : 0);
  };

  const total = chosen > 0 ? ticks().length : 0;

  return (
    <div hidden={chosen === 0}>
      <StaffForm
        id={SELECTION_FORM}
        action={moveMedia}
        className={styles.bar}
        onSaved={() => tickAll(false)}
      >
        <span className={styles.barCount} aria-live="polite">
          {chosen} {chosen === 1 ? 'file' : 'files'} ticked
        </span>
        {chosen < total && (
          <button type="button" className={styles.barLink} onClick={() => tickAll(true)}>
            Tick all {total} on this page
          </button>
        )}
        <button type="button" className={styles.barLink} onClick={() => tickAll(false)}>
          Clear
        </button>
        <span className={styles.barMove}>
          <label htmlFor="move-to">Move to</label>
          <select id="move-to" name="folderId" defaultValue="">
            <option value="">No folder (top of the library)</option>
            {folders.map((folder) => (
              <option
                key={folder.value}
                value={folder.value}
                disabled={folder.value === currentFolder}
              >
                {folder.label}
              </option>
            ))}
          </select>
          <button type="submit">Move</button>
        </span>
      </StaffForm>
    </div>
  );
}
