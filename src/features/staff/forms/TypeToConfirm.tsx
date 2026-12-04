'use client';

import { useId, useState } from 'react';
import { TrashIcon } from '../components/icons';
import staff from '../components/Staff.module.css';
import styles from './TypeToConfirm.module.css';

interface Props {
  // What has to be typed, such as the product's name.
  name: string;
  label: string;
}

// For deleting something big: the button only works once its name is typed.
export function TypeToConfirm({ name, label }: Props) {
  const id = useId();
  const [typed, setTyped] = useState('');
  const matches = typed.trim().toLowerCase() === name.trim().toLowerCase();
  return (
    <div className={styles.row}>
      <input type="hidden" name="confirm" value={matches ? 'on' : ''} />
      <label htmlFor={id} className={styles.label}>
        Type <strong>{name}</strong> to confirm
      </label>
      <input
        id={id}
        className={styles.input}
        value={typed}
        onChange={(event) => setTyped(event.currentTarget.value)}
        autoComplete="off"
        placeholder={name}
      />
      <button
        type="submit"
        className={staff.dangerButton}
        aria-disabled={!matches || undefined}
        onClick={(event) => {
          if (!matches) event.preventDefault();
        }}
      >
        <TrashIcon />
        {label}
      </button>
    </div>
  );
}
