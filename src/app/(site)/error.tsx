'use client';

import { reportProblem } from '@/lib/report-problem';
import { PageRecovery } from '@/ui/PageRecovery/PageRecovery';
import { appToast } from '@/ui/Toast/app-toasts';

const report = (problem: { message: string; digest?: string; detail?: string }) =>
  reportProblem({ area: 'shop', ...problem });

export default function SiteError({ error, reset }: { error: Error; reset: () => void }) {
  return <PageRecovery error={error} reset={reset} failed={appToast.failure} report={report} />;
}
