'use client';

import '@/tokens/tokens.css';
import './globals.css';
import '@/ui/Button/button.css';
import { useEffect } from 'react';
import { reportProblem } from '@/lib/report-problem';
import { AppToasts, appToast } from '@/ui/Toast/app-toasts';

// The whole site failed to draw, so there is no page to stay on: only the message and Try again.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportProblem({
      area: 'shop',
      message: error.message || 'The whole page failed to draw',
      digest: error.digest,
      detail: error.stack,
    });
    appToast.failure(
      "That page didn't load",
      'Nothing has been lost. Try again in a moment.',
      reset,
    );
  }, [error, reset]);
  return (
    <html lang="en-GB">
      <body>
        <AppToasts />
      </body>
    </html>
  );
}
