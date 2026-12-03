'use client';

import { useRef } from 'react';
import { Checkbox, type CheckboxProps } from '@/ui/Checkbox/Checkbox';

// A tick box whose ticks reach the form like a typed change, so the preview follows at once.
export function FormCheckbox(props: CheckboxProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Checkbox
      {...props}
      inputRef={input}
      onChange={() =>
        requestAnimationFrame(() =>
          input.current?.dispatchEvent(new Event('change', { bubbles: true })),
        )
      }
    />
  );
}
