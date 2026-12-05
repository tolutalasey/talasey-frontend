'use client';

import { useEffect, useRef } from 'react';
import { reportProblem } from '../report-problem';
import { startTrail } from './trail';
import { WORDING } from './wording';

interface Props {
  area: 'shop' | 'admin';
  failed: (title: string, description?: string) => string;
  notice: (title: string, description?: string) => string;
  close: (key: string) => void;
  // Staff see a short reference they can send on. Shoppers don't.
  withReference?: boolean;
}

const RELOADED = 'talasey-reloaded-for-update';
const NEW_VERSION =
  /ChunkLoadError|Loading chunk|dynamically imported module|Importing a module script failed/i;
const LOST_CONNECTION = /Failed to fetch|NetworkError|Load failed|network connection was lost/i;
const NOISE = /ResizeObserver loop|^Script error\.?$|Non-Error promise rejection captured/i;

function textOf(reason: unknown): { message: string; stack?: string; name?: string } {
  if (reason instanceof Error)
    return { message: reason.message, stack: reason.stack, name: reason.name };
  return { message: typeof reason === 'string' ? reason : 'Something failed without a message' };
}

// Catches failures nothing else on the page caught, so a button that broke never just does
// nothing: the person gets a short toast and the problem goes to the error log.
export function ErrorCatcher({ area, failed, notice, close, withReference }: Props) {
  const say = useRef({ failed, notice, close });
  useEffect(() => {
    say.current = { failed, notice, close };
  });

  useEffect(() => {
    const stopTrail = startTrail();

    const handle = (reason: unknown) => {
      const { message, stack, name } = textOf(reason);
      if (name === 'AbortError' || NOISE.test(message)) return;
      if (NEW_VERSION.test(message) || name === 'ChunkLoadError') {
        if (sessionStorage.getItem(RELOADED)) return;
        sessionStorage.setItem(RELOADED, '1');
        say.current.notice(WORDING.updated.title, WORDING.updated.description);
        window.setTimeout(() => window.location.reload(), 1200);
        return;
      }
      if (!navigator.onLine || LOST_CONNECTION.test(message)) {
        say.current.failed(WORDING.offline.title, WORDING.offline.description);
        return;
      }
      const reference = reportProblem({
        area,
        message: message || 'Unknown failure',
        detail: stack,
      });
      say.current.failed(
        WORDING.ourSide.title,
        withReference
          ? `${WORDING.ourSide.description} Ref ${reference}`
          : WORDING.ourSide.description,
      );
    };

    const onError = (event: ErrorEvent) => {
      if (event.filename && !event.filename.startsWith(window.location.origin)) return;
      handle(event.error ?? event.message);
    };
    const onRejection = (event: PromiseRejectionEvent) => handle(event.reason);
    let offline: string | null = null;
    const onOffline = () => {
      offline = say.current.failed(WORDING.offline.title, WORDING.offline.description);
    };
    const onOnline = () => {
      if (offline) say.current.close(offline);
      offline = null;
      say.current.notice(WORDING.backOnline.title, WORDING.backOnline.description);
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    const settled = window.setTimeout(() => sessionStorage.removeItem(RELOADED), 10_000);
    return () => {
      stopTrail();
      window.clearTimeout(settled);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [area, withReference]);

  return null;
}
