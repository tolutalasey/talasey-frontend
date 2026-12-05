'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useEffect, useRef } from 'react';
import { movedWithinSite, useNavigationMemory } from './navigation-memory';

export interface RecoveryNotice {
  // Shows the problem as a toast, with a way to try the page again.
  failed: (title: string, description: string, retry: () => void) => void;
  // Adds it to the error log staff can read.
  report: (problem: { message: string; digest?: string; detail?: string }) => string;
  // Staff see a short reference they can send on.
  withReference?: boolean;
}

interface Props extends RecoveryNotice {
  error: Error & { digest?: string };
  reset: () => void;
}

// When a page can't be drawn, the visitor stays where they were: back on the page they came
// from if they moved here within the site, with a toast saying what happened and a Try again.
export function PageRecovery({ error, reset, failed, report, withReference }: Props) {
  const router = useRouter();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    console.error(error);
    const reference = report({
      message: error.message || 'A page did not load',
      digest: error.digest,
      detail: error.stack,
    });
    const address = window.location.pathname + window.location.search;
    const retry = () =>
      startTransition(() => {
        if (window.location.pathname + window.location.search === address) {
          router.refresh();
          reset();
        } else {
          router.push(address);
        }
      });
    const said = 'Nothing has been lost. Try again in a moment.';
    failed("That page didn't load", withReference ? `${said} Ref ${reference}` : said, retry);
    if (movedWithinSite()) router.back();
  }, [error, failed, report, reset, router, withReference]);

  return null;
}

// Remembers moves between pages, so a failed page can send the visitor back to the last one.
export function NavigationMemory() {
  useNavigationMemory();
  return null;
}
