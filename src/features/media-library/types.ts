import type { paths } from '@/api-client';

type Json<T> = T extends { content: { 'application/json': infer Body } } ? Body : never;

export type MediaFile = Json<paths['/admin/media/{id}']['get']['responses'][200]>;
export type MediaSummary = Omit<MediaFile, 'usedOn'>;
export type MediaKind = MediaSummary['kind'];
export type OldSiteProgress = Json<paths['/admin/media/old-site']['get']['responses'][200]>;
export type MediaFolder = Json<paths['/admin/media-folders']['get']['responses'][200]>[number];
export type MediaView = 'boxes' | 'list';

// The form that moves ticked files; their tick boxes sit across the page.
export const SELECTION_FORM = 'media-move';

export const KIND_LABEL: Record<MediaKind, string> = { photo: 'Photo', document: 'PDF' };

export const sizeText = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
