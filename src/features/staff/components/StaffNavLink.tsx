'use client';

import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

interface Props {
  href: string;
  title?: string;
  children: ReactNode;
}

export function StaffNavLink({ href, title, children }: Props) {
  const pathname = usePathname();
  const home = href.split('/').filter(Boolean).length === 1;
  const current = home ? pathname === href : pathname.startsWith(href);
  return (
    <NextLink href={href} title={title} aria-current={current ? 'page' : undefined}>
      {children}
    </NextLink>
  );
}
