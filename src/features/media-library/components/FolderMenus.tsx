import { Button } from '@/ui/Button/Button';
import { TextField } from '@/ui/TextField/TextField';
import { CreateMenu, FolderIcon, PencilIcon, staffStyles } from '@/features/staff';
import { createFolder, deleteFolder, renameFolder } from '../actions';
import type { MediaFolder } from '../types';
import styles from './MediaLibrary.module.css';

export function NewFolderMenu({ parent }: { parent?: MediaFolder }) {
  return (
    <CreateMenu label="New folder" icon={<FolderIcon />} variant="secondary">
      <form action={createFolder}>
        {parent && <input type="hidden" name="parentId" value={parent.id} />}
        <TextField
          label="Folder name"
          name="name"
          isRequired
          description={parent ? `Goes inside ${parent.name}` : 'Goes at the top of the library'}
        />
        <Button type="submit">Make the folder</Button>
      </form>
    </CreateMenu>
  );
}

export function EditFolderMenu({ folder }: { folder: MediaFolder }) {
  const empty = folder.files === 0 && folder.folders === 0;
  return (
    <CreateMenu label="Edit folder" icon={<PencilIcon />} variant="secondary">
      <form action={renameFolder}>
        <input type="hidden" name="id" value={folder.id} />
        <TextField label="Folder name" name="name" defaultValue={folder.name} isRequired />
        <Button type="submit" variant="secondary">
          Save name
        </Button>
      </form>
      <form action={deleteFolder} className={styles.menuDanger}>
        <input type="hidden" name="id" value={folder.id} />
        {folder.parentId && <input type="hidden" name="parentId" value={folder.parentId} />}
        {empty ? (
          <button type="submit" className={staffStyles.dangerButton}>
            Delete this folder
          </button>
        ) : (
          <p className={styles.menuNote}>
            Move everything out of this folder to delete it. The files themselves are never deleted
            with a folder.
          </p>
        )}
      </form>
    </CreateMenu>
  );
}
