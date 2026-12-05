'use client';

import { CheckCircleIcon } from '../components/icons';
import { useFormState } from './form-state';
import styles from './SaveButton.module.css';

interface Props {
  form: string;
  label?: string;
  busyLabel?: string;
  // Greyed out as "Saved" until something changes, for editors of something that exists.
  editsExisting?: boolean;
  variant?: 'primary' | 'secondary';
  // For forms with several buttons, such as Save draft and Publish.
  name?: string;
  value?: string;
}

// Shows when the form is saving and when it has saved, and can't be pressed twice.
export function SaveButton({
  form,
  label = 'Save',
  busyLabel = 'Saving…',
  editsExisting,
  variant = 'primary',
  name,
  value,
}: Props) {
  const { dirty, pending, justSaved } = useFormState(form);
  const nothing = editsExisting && !dirty && !pending;
  return (
    <button
      type="submit"
      form={form}
      name={name}
      value={value}
      className={styles.button}
      data-variant={variant}
      data-state={pending ? 'busy' : justSaved ? 'done' : nothing ? 'saved' : 'ready'}
      aria-disabled={pending || nothing || undefined}
      onClick={(event) => {
        if (pending || nothing) event.preventDefault();
      }}
    >
      <span className={styles.spinner} aria-hidden="true" />
      <CheckCircleIcon className={styles.tick} aria-hidden="true" />
      <span className={styles.text}>
        {pending ? busyLabel : justSaved || nothing ? 'Saved' : label}
      </span>
      <span className={styles.sizer} aria-hidden="true">
        {label.length > busyLabel.length ? label : busyLabel}
      </span>
    </button>
  );
}
