import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  AREA_LABEL,
  ErrorActions,
  ErrorHits,
  errorLogStyles as log,
  STATUS_LABEL,
  when,
} from '@/features/admin';
import { NotAllowed, PageHeader, requireStaff, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Problem' };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ErrorProblem({ params }: Props) {
  const { id } = await params;
  if (!(await requireStaff('admin', 'audit')).allowed) return <NotAllowed />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const api = await staffApi();
  const [{ data: group }, { data: hits = [] }] = await Promise.all([
    api.GET('/admin/errors/{id}', { params: { path: { id } } }),
    api.GET('/admin/errors/{id}/hits', { params: { path: { id } } }),
  ]);
  if (!group) notFound();
  return (
    <>
      <PageHeader
        title={group.title}
        description={`${AREA_LABEL[group.area]} · ${group.page} · ${STATUS_LABEL[group.status]} · seen ${group.count} ${group.count === 1 ? 'time' : 'times'} since ${when(group.firstSeenAt)}, last ${when(group.lastSeenAt)}`}
      />
      <ErrorActions group={group} />
      <h2 className={log.heading}>Each time it happened</h2>
      <ErrorHits hits={hits} />
    </>
  );
}
