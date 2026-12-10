import type { Metadata } from 'next';
import Form from 'next/form';
import NextLink from 'next/link';
import { ErrorLog, errorLogStyles as log } from '@/features/admin';
import {
  NotAllowed,
  PageHeader,
  startStaffCheck,
  SearchAsYouType,
  SearchIcon,
  staffApi,
  staffStyles as styles,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Error log' };

const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'fixed', label: 'Fixed' },
  { value: 'ignored', label: 'Ignored' },
  { value: 'all', label: 'All' },
] as const;

const AREAS = [
  { value: undefined, label: 'Everywhere' },
  { value: 'admin', label: 'Admin' },
  { value: 'shop', label: 'Shop' },
  { value: 'server', label: 'Server' },
] as const;

type Status = (typeof STATUSES)[number]['value'];
type Area = 'admin' | 'shop' | 'server';

interface Props {
  searchParams: Promise<{ status?: string; area?: string; search?: string }>;
}

const hrefFor = (status: Status, area?: Area, search?: string) => {
  const query = new URLSearchParams();
  if (status !== 'new') query.set('status', status);
  if (area) query.set('area', area);
  if (search) query.set('search', search);
  const text = query.toString();
  return `/admin/errors/${text ? `?${text}` : ''}`;
};

export default async function Errors({ searchParams }: Props) {
  const asked = await searchParams;
  const access = startStaffCheck('admin', 'audit');
  const status: Status = STATUSES.find((each) => each.value === asked.status)?.value ?? 'new';
  const area = AREAS.find((each) => each.value === asked.area)?.value as Area | undefined;
  const search = asked.search?.trim().slice(0, 100) || undefined;
  const { data: groups = [] } = await (
    await staffApi()
  ).GET('/admin/errors', {
    params: { query: { status: status === 'all' ? undefined : status, area, search } },
  });
  if (!(await access).allowed) return <NotAllowed />;
  return (
    <>
      <PageHeader
        title="Error log"
        description="Problems people ran into on the shop, in the admin and on the server. Each one shows once, with how often it happened. Mark it fixed when it's sorted."
      />
      <nav aria-label="Show" className={styles.tabs}>
        {STATUSES.map((each) => (
          <NextLink
            key={each.value}
            href={hrefFor(each.value, area, search)}
            aria-current={status === each.value ? 'page' : undefined}
          >
            {each.label}
          </NextLink>
        ))}
      </nav>
      <div className={log.filters}>
        <nav aria-label="Where" className={styles.tabs}>
          {AREAS.map((each) => (
            <NextLink
              key={each.label}
              href={hrefFor(status, each.value, search)}
              aria-current={area === each.value ? 'page' : undefined}
            >
              {each.label}
            </NextLink>
          ))}
        </nav>
        <Form
          role="search"
          action="/admin/errors/"
          replace
          scroll={false}
          className={styles.search}
        >
          {status !== 'new' && <input type="hidden" name="status" value={status} />}
          {area && <input type="hidden" name="area" value={area} />}
          <SearchIcon />
          <SearchAsYouType
            name="search"
            defaultValue={search}
            placeholder="Message, page or Ref"
            aria-label="Find a problem"
          />
        </Form>
      </div>
      <ErrorLog groups={groups} searched={Boolean(search)} />
    </>
  );
}
