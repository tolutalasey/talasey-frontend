'use client';

import type { ReactNode } from 'react';
import { SafeSection } from '@/ui/SafeSection/SafeSection';
import { reportProblem } from '../report-problem';

interface Props {
  area: 'shop' | 'admin';
  label: string;
  children: ReactNode;
  hideWhenFailed?: boolean;
  fallback?: ReactNode;
}

// A part of a page that fails on its own: the rest keeps working and the problem is logged.
export function Section({ area, label, children, hideWhenFailed, fallback }: Props) {
  return (
    <SafeSection
      label={label}
      hideWhenFailed={hideWhenFailed}
      fallback={fallback}
      onError={(error) =>
        reportProblem({
          area,
          message: `${label} didn't load: ${error.message}`,
          detail: error.stack,
        })
      }
    >
      {children}
    </SafeSection>
  );
}
