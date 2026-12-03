import type { Metadata } from 'next';
import { AddMediaMenu, MediaLibrary, type MediaKind } from '@/features/media-library';
import { NotAllowed, Notice, PageHeader, requireStaff, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Media library' };

interface Props {
  searchParams: Promise<{ kind?: string; search?: string; message?: string; error?: string }>;
}

export default async function Media({ searchParams }: Props) {
  const { kind: kindParam, search, message, error } = await searchParams;
  if (!(await requireStaff('admin', 'uploads')).allowed) return <NotAllowed />;
  const kind: MediaKind | undefined =
    kindParam === 'photo' || kindParam === 'document' ? kindParam : undefined;
  const api = await staffApi();
  const [{ data: files = [] }, { data: oldSite = null }] = await Promise.all([
    api.GET('/admin/media', { params: { query: { kind, search } } }),
    api.GET('/admin/media/old-site'),
  ]);
  return (
    <>
      <PageHeader
        title="Media library"
        description="Every photo and PDF. Replace one here and it changes on every page that uses it."
        actions={<AddMediaMenu />}
      />
      <Notice message={message} error={error} />
      <MediaLibrary files={files} kind={kind} search={search} oldSite={oldSite} />
    </>
  );
}
