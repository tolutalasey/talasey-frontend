'use client';

import { ErrorCatcher } from '@/lib/problems/ErrorCatcher';
import { appToast } from '@/ui/Toast/app-toasts';

export function ShopErrorCatcher() {
  return (
    <ErrorCatcher
      area="shop"
      failed={appToast.failure}
      notice={appToast.notice}
      close={appToast.close}
    />
  );
}
