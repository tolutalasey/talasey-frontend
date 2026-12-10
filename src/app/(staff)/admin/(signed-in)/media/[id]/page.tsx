import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { folderChoices, libraryHref, MediaDetail, pathOf } from '@/features/media-library';
import { NotAllowed, Notice, PageHeader, startStaffCheck, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'File' };

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ message?: string; error?: string }>;
}

export default async function MediaFilePage({ params, searchParams }: Props) {
  const [{ id }, { message, error }] = await Promise.all([params, searchParams]);
  const access = startStaffCheck('admin', 'uploads');
  const api = await staffApi();
  const [{ data: file }, { data: folders = [] }] = await Promise.all([
    api.GET('/admin/media/{id}', { params: { path: { id } } }),
    api.GET('/admin/media-folders'),
  ]);
  if (!(await access).allowed) return <NotAllowed />;
  if (!file) notFound();
  const folder = folders.find((each) => each.id === file.folderId);
  return (
    <>
      <PageHeader
        back={{
          href: libraryHref({ folder: folder?.id }),
          label: folder ? pathOf(folders, folder.id) : 'Media library',
        }}
        title={file.name}
      />
      <Notice message={message} error={error} />
      <MediaDetail file={file} folders={folderChoices(folders)} />
    </>
  );
}
