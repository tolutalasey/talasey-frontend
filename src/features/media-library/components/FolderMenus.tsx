import { TextField } from '@/ui/TextField/TextField';
import {
  ConfirmButton,
  CreateMenu,
  FolderIcon,
  PencilIcon,
  SaveButton,
  StaffForm,
} from '@/features/staff';
import { createFolder, deleteFolder, renameFolder } from '../actions';
import type { MediaFolder } from '../types';
import styles from './MediaLibrary.module.css';

export function NewFolderMenu({ parent }: { parent?: MediaFolder }) {
  return (
    <CreateMenu label="New folder" icon={<FolderIcon />} variant="secondary">
      <StaffForm id="new-folder" action={createFolder}>
        {parent && <input type="hidden" name="parentId" value={parent.id} />}
        <TextField
          label="Folder name"
          name="name"
          isRequired
          description={parent ? `Goes inside ${parent.name}` : 'Goes at the top of the library'}
        />
        <SaveButton form="new-folder" label="Make the folder" busyLabel="Making…" />
      </StaffForm>
    </CreateMenu>
  );
}

export function EditFolderMenu({ folder }: { folder: MediaFolder }) {
  const empty = folder.files === 0 && folder.folders === 0;
  return (
    <CreateMenu label="Edit folder" icon={<PencilIcon />} variant="secondary">
      <StaffForm id="rename-folder" action={renameFolder}>
        <input type="hidden" name="id" value={folder.id} />
        <TextField label="Folder name" name="name" defaultValue={folder.name} isRequired />
        <SaveButton form="rename-folder" label="Save name" variant="secondary" />
      </StaffForm>
      <StaffForm id="delete-folder" action={deleteFolder} className={styles.menuDanger}>
        <input type="hidden" name="id" value={folder.id} />
        {folder.parentId && <input type="hidden" name="parentId" value={folder.parentId} />}
        {empty ? (
          <ConfirmButton
            label="Delete this folder"
            title={`Delete the folder ${folder.name}?`}
            confirm="Delete folder"
          >
            <p>The folder is empty, so no files are affected.</p>
          </ConfirmButton>
        ) : (
          <p className={styles.menuNote}>
            Move everything out of this folder to delete it. The files themselves are never deleted
            with a folder.
          </p>
        )}
      </StaffForm>
    </CreateMenu>
  );
}
