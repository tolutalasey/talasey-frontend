'use client';

import { toast } from '@/features/staff/client';
import { PageRecovery } from '@/ui/PageRecovery/PageRecovery';

export default function StaffError({ error, reset }: { error: Error; reset: () => void }) {
  return <PageRecovery error={error} reset={reset} failed={toast.failure} />;
}
