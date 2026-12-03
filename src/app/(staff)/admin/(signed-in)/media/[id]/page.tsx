import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MediaDetail } from '@/features/media-library';
import { NotAllowed, Notice, PageHeader, requireStaff, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'File' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function MediaFilePage({ params, searchParams }: Props) {
  const [{ id }, { message, error }] = await Promise.all([params, searchParams]);
  if (!(await requireStaff('admin', 'uploads')).allowed) return <NotAllowed />;
  const { data: file } = await (
    await staffApi()
  ).GET('/admin/media/{id}', {
    params: { path: { id } },
  });
  if (!file) notFound();
  return (
    <>
      <PageHeader back={{ href: '/admin/media/', label: 'Media library' }} title={file.name} />
      <Notice message={message} error={error} />
      <MediaDetail file={file} />
    </>
  );
}
