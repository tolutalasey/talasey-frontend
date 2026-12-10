import type { Metadata } from 'next';
import NextLink from 'next/link';
import {
  AddMediaMenu,
  EditFolderMenu,
  libraryHref,
  MediaLibrary,
  NewFolderMenu,
  trailTo,
  type LibraryPlace,
  type MediaKind,
} from '@/features/media-library';
import { NotAllowed, Notice, PageHeader, startStaffCheck, staffApi } from '@/features/staff';

export const metadata: Metadata = { title: 'Media library' };

interface Props {
  searchParams: Promise<{
    folder?: string;
    kind?: string;
    search?: string;
    view?: string;
    page?: string;
    message?: string;
    error?: string;
  }>;
}

export default async function Media({ searchParams }: Props) {
  const params = await searchParams;
  const access = startStaffCheck('admin', 'uploads');
  const kind: MediaKind | undefined =
    params.kind === 'photo' || params.kind === 'document' ? params.kind : undefined;
  const search = params.search?.trim() || undefined;
  const api = await staffApi();
  const [{ data: folders = [] }, { data: oldSite = null }] = await Promise.all([
    api.GET('/admin/media-folders'),
    api.GET('/admin/media/old-site'),
  ]);
  if (!(await access).allowed) return <NotAllowed />;
  const folder = folders.find((each) => each.id === params.folder);
  const place: LibraryPlace = {
    folder: folder?.id,
    kind,
    search,
    view: params.view === 'list' ? 'list' : 'boxes',
    page: Number.parseInt(params.page ?? '1', 10) || 1,
  };
  const { data: files = [] } = await api.GET('/admin/media', {
    params: { query: { kind, search, folder: search ? undefined : (folder?.id ?? 'none') } },
  });
  const trail = trailTo(folders, folder?.id);
  const parent = trail.at(-2);

  return (
    <>
      <PageHeader
        back={
          folder
            ? {
                href: libraryHref({ folder: parent?.id, view: place.view }),
                label: parent?.name ?? 'Media library',
              }
            : undefined
        }
        eyebrow={
          folder ? (
            <NextLink href={libraryHref({ view: place.view })}>Media library</NextLink>
          ) : undefined
        }
        title={folder?.name ?? 'Media library'}
        description={
          folder
            ? undefined
            : 'Every photo and PDF, sorted into folders. Replace one here and it changes on every page that uses it.'
        }
        actions={
          <>
            {folder && <EditFolderMenu folder={folder} />}
            <NewFolderMenu parent={folder} />
            <AddMediaMenu folder={folder} back={libraryHref(place)} />
          </>
        }
      />
      <Notice message={params.message} error={params.error} />
      <MediaLibrary files={files} folders={folders} place={place} oldSite={oldSite} />
    </>
  );
}
