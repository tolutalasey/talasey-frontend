import type { MediaKind, MediaView } from './types';

export interface LibraryPlace {
  folder?: string;
  kind?: MediaKind;
  search?: string;
  view?: MediaView;
  page?: number;
}

export const LIBRARY = '/admin/media/';

export function libraryHref({ folder, kind, search, view, page }: LibraryPlace) {
  const params = new URLSearchParams({
    ...(folder && { folder }),
    ...(kind && { kind }),
    ...(search && { search }),
    ...(view === 'list' && { view }),
    ...(page && page > 1 && { page: String(page) }),
  });
  return `${LIBRARY}${params.size ? `?${params}` : ''}`;
}
