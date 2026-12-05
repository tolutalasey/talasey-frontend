import type { Metadata } from 'next';
import NextLink from 'next/link';
import { ErrorLog } from '@/features/admin';
import {
  NotAllowed,
  PageHeader,
  requireStaff,
  staffApi,
  staffStyles as styles,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Error log' };

const AREAS = [
  { value: undefined, label: 'Everything' },
  { value: 'admin', label: 'Admin' },
  { value: 'shop', label: 'Shop' },
  { value: 'server', label: 'Server' },
] as const;

type Area = 'admin' | 'shop' | 'server';

interface Props {
  searchParams: Promise<{ area?: string }>;
}

export default async function Errors({ searchParams }: Props) {
  const { area: asked } = await searchParams;
  if (!(await requireStaff('admin', 'audit')).allowed) return <NotAllowed />;
  const area = AREAS.find((each) => each.value === asked)?.value as Area | undefined;
  const { data: errors = [] } = await (
    await staffApi()
  ).GET('/admin/errors', { params: { query: { area } } });
  return (
    <>
      <PageHeader
        title="Error log"
        description="Problems people ran into on the shop and in the admin, newest first, kept for 90 days."
      />
      <nav aria-label="Show" className={styles.tabs}>
        {AREAS.map((each) => (
          <NextLink
            key={each.label}
            href={each.value ? `/admin/errors/?area=${each.value}` : '/admin/errors/'}
            aria-current={area === each.value ? 'page' : undefined}
          >
            {each.label}
          </NextLink>
        ))}
      </nav>
      <ErrorLog errors={errors} />
    </>
  );
}
