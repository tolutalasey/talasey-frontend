'use client';

import type { ReactNode } from 'react';
import { StaffForm, type FormAction } from '@/features/staff/client';
import { productRules } from '../product-rules';

interface Props {
  id: string;
  action: FormAction;
  className?: string;
  children: ReactNode;
}

// The product editor's form, with its own rules checked in the browser before saving.
export function ProductForm({ id, action, className, children }: Props) {
  return (
    <StaffForm
      id={id}
      action={action}
      rules={productRules}
      className={className}
      summary={false}
      quiet
      keepsDraft
    >
      {children}
    </StaffForm>
  );
}
