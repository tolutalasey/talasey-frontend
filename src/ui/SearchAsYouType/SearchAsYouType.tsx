'use client';

import { useRef, type InputHTMLAttributes } from 'react';

const PAUSE_MS = 200;

// A search box that sends its form a moment after typing stops, so nobody has to press Enter.
// For results the server finds; staff lists already on the page filter themselves instead.
export function SearchAsYouType(props: InputHTMLAttributes<HTMLInputElement>) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <input
      type="search"
      {...props}
      onChange={(event) => {
        const form = event.currentTarget.form;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => form?.requestSubmit(), PAUSE_MS);
      }}
    />
  );
}
