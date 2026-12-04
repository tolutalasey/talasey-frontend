'use client';

import '@/tokens/tokens.css';
import './globals.css';
import { useEffect } from 'react';
import { AppToasts, appToast } from '@/ui/Toast/app-toasts';

// The whole site failed to draw, so there is no page to stay on: only the message and Try again.
export default function GlobalError({ reset }: { reset: () => void }) {
  useEffect(() => {
    appToast.failure(
      "That page didn't load",
      'Nothing has been lost. Try again in a moment.',
      reset,
    );
  }, [reset]);
  return (
    <html lang="en-GB">
      <body>
        <AppToasts />
      </body>
    </html>
  );
}
