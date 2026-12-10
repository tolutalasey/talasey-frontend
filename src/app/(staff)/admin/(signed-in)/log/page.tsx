import type { Metadata } from 'next';
import NextLink from 'next/link';
import { ChangeLog, LOG_SUBJECTS } from '@/features/admin';
import {
  NotAllowed,
  Notice,
  PageHeader,
  startStaffCheck,
  staffApi,
  staffStyles as styles,
} from '@/features/staff';

export const metadata: Metadata = { title: 'Change log' };

interface Props {
  searchParams: Promise<{ subject?: string; subjectId?: string; message?: string; error?: string }>;
}

export default async function Log({ searchParams }: Props) {
  const { subject, subjectId, message, error } = await searchParams;
  const access = startStaffCheck('admin', 'audit');
  const { data: entries = [] } = await (
    await staffApi()
  ).GET('/admin/audit', {
    params: { query: { subject, subjectId, limit: 100 } },
  });
  if (!(await access).allowed) return <NotAllowed />;
  const back = `/admin/log/${subject ? `?subject=${subject}&subjectId=${subjectId ?? ''}` : ''}`;
  return (
    <>
      <PageHeader
        title="Change log"
        description={
          <>
            Every change staff make, newest first. &ldquo;Put back as before&rdquo; undoes one
            change and is logged too.
          </>
        }
      />
      <Notice message={message} error={error} />
      {!subjectId && (
        <nav aria-label="Show" className={styles.tabs}>
          <NextLink href="/admin/log/" aria-current={!subject ? 'page' : undefined}>
            Everything
          </NextLink>
          {LOG_SUBJECTS.map((each) => (
            <NextLink
              key={each.subject}
              href={`/admin/log/?subject=${each.subject}`}
              aria-current={subject === each.subject ? 'page' : undefined}
            >
              {each.label}
            </NextLink>
          ))}
        </nav>
      )}
      {subjectId && (
        <p>
          <NextLink href="/admin/log/">Show every change</NextLink>
        </p>
      )}
      <ChangeLog entries={entries} back={back} />
    </>
  );
}
