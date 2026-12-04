'use client';

import { PageRecovery } from '@/ui/PageRecovery/PageRecovery';
import { appToast } from '@/ui/Toast/app-toasts';

export default function SiteError({ error, reset }: { error: Error; reset: () => void }) {
  return <PageRecovery error={error} reset={reset} failed={appToast.failure} />;
}
