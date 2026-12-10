'use client';

import '@/tokens/tokens.css';
import './globals.css';
import { useEffect } from 'react';
import { reportProblem } from '@/lib/report-problem';
import { AppToasts, appToast } from '@/ui/Toast/app-toasts';

const RELOADED = 'talasey-reloaded';
const WITHIN_MS = 30_000;

// Whether this address was already reloaded a moment ago, so a page that keeps failing isn't
// reloaded over and over.
function reloadedJustNow(address: string) {
  try {
    const last = JSON.parse(sessionStorage.getItem(RELOADED) ?? 'null') as {
      address: string;
      at: number;
    } | null;
    return last?.address === address && Date.now() - last.at < WITHIN_MS;
  } catch {
    return true;
  }
}

function markReloaded(address: string) {
  try {
    sessionStorage.setItem(RELOADED, JSON.stringify({ address, at: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

// Every part of the header, footer and overlays fails on its own, so this only runs if the
// site's frame itself can't be drawn. The page is loaded again once, quietly, which clears most
// causes, such as a deploy landing mid-visit; only if that fails too is the problem shown.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    reportProblem({
      area: 'shop',
      message: error.message || 'The whole page failed to draw',
      digest: error.digest,
      detail: error.stack,
    });
    const address = window.location.pathname + window.location.search;
    if (!reloadedJustNow(address) && markReloaded(address)) {
      window.location.reload();
      return;
    }
    appToast.failure("That page didn't load", 'Nothing has been lost. Try again in a moment.', () =>
      window.location.reload(),
    );
  }, [error]);
  return (
    <html lang="en-GB">
      <body>
        <AppToasts />
      </body>
    </html>
  );
}
