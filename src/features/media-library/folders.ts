import type { MediaFolder } from './types';

export interface FolderChoice {
  value: string;
  label: string;
}

// The folders from the top down to this one.
export function trailTo(folders: MediaFolder[], id: string | undefined): MediaFolder[] {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const trail: MediaFolder[] = [];
  for (
    let at = id ? byId.get(id) : undefined;
    at;
    at = at.parentId ? byId.get(at.parentId) : undefined
  ) {
    if (trail.includes(at)) break;
    trail.unshift(at);
  }
  return trail;
}

export const pathOf = (folders: MediaFolder[], id: string) =>
  trailTo(folders, id)
    .map((folder) => folder.name)
    .join(' / ');

export const childrenOf = (folders: MediaFolder[], parentId: string | null) =>
  folders.filter((folder) => folder.parentId === parentId);

// Every folder by its full path, for a move menu.
export function folderChoices(folders: MediaFolder[]): FolderChoice[] {
  return folders
    .map((folder) => ({ value: folder.id, label: pathOf(folders, folder.id) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'en-GB', { numeric: true }));
}
