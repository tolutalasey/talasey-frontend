'use client';

import type { ButtonHTMLAttributes } from 'react';
import { useFormStatus } from 'react-dom';

// A plain submit button, for ones styled as links or in menus, that can't be pressed twice
// while its form is being sent.
export function FormButton(props: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'>) {
  const { pending } = useFormStatus();
  return (
    <button
      {...props}
      type="submit"
      disabled={props.disabled || pending}
      aria-busy={pending || undefined}
      data-pending={pending || undefined}
    />
  );
}
