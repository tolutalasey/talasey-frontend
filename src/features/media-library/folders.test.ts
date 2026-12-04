import { describe, expect, it } from 'vitest';
import { folderChoices, trailTo } from './folders';
import { libraryHref } from './library-href';

const folders = [
  { id: 'a', name: 'Pergolas', parentId: null, files: 0, folders: 2 },
  { id: 'b', name: 'Prestige', parentId: 'a', files: 4, folders: 0 },
  { id: 'c', name: 'Grass', parentId: null, files: 9, folders: 0 },
];

describe('media folders', () => {
  it('walks from the top to a folder', () => {
    expect(trailTo(folders, 'b').map((folder) => folder.name)).toEqual(['Pergolas', 'Prestige']);
    expect(trailTo(folders, undefined)).toEqual([]);
  });

  it('lists every folder by its full path', () => {
    expect(folderChoices(folders).map((choice) => choice.label)).toEqual([
      'Grass',
      'Pergolas',
      'Pergolas / Prestige',
    ]);
  });

  it('keeps the place in the address, leaving out the defaults', () => {
    expect(libraryHref({})).toBe('/admin/media/');
    expect(libraryHref({ folder: 'b', view: 'list', page: 2 })).toBe(
      '/admin/media/?folder=b&view=list&page=2',
    );
    expect(libraryHref({ view: 'boxes', page: 1 })).toBe('/admin/media/');
  });
});
