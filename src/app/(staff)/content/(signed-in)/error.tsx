'use client';

import { toast } from '@/features/staff/client';
import { reportProblem } from '@/lib/report-problem';
import { PageRecovery } from '@/ui/PageRecovery/PageRecovery';

const report = (problem: { message: string; digest?: string; detail?: string }) =>
  reportProblem({ area: 'admin', ...problem });

export default function StaffError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <PageRecovery
      error={error}
      reset={reset}
      failed={toast.failure}
      report={report}
      withReference
    />
  );
}
