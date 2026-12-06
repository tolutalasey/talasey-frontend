import NextLink from 'next/link';
import { SelectField } from '@/ui/SelectField/SelectField';
import { TextField } from '@/ui/TextField/TextField';
import {
  DocumentIcon,
  FilePicker,
  ExternalIcon,
  HistoryIcon,
  ConfirmButton,
  SaveButton,
  StaffForm,
  staffStyles as styles,
} from '@/features/staff';
import { deleteMedia, moveMedia, renameMedia, replaceMedia } from '../actions';
import type { FolderChoice } from '../folders';
import { shownUrl } from '../library-href';
import own from './MediaLibrary.module.css';
import { KIND_LABEL, sizeText, type MediaFile } from '../types';

interface Props {
  file: MediaFile;
  folders: FolderChoice[];
}

export function MediaDetail({ file, folders }: Props) {
  return (
    <div className={styles.editor}>
      <div className={styles.editorMain}>
        <section className={styles.panel} aria-labelledby="preview">
          <h2 id="preview">{KIND_LABEL[file.kind]}</h2>
          {file.kind === 'photo' ? (
            <figure className={own.whole}>
              {/* eslint-disable-next-line @next/next/no-img-element -- staff preview, never on the shop */}
              <img src={shownUrl(file)} alt="" />
              <a href={file.url} target="_blank" rel="noreferrer">
                Open full size <ExternalIcon />
              </a>
            </figure>
          ) : (
            <p>
              <a href={file.url} target="_blank" rel="noreferrer">
                <DocumentIcon /> Open the PDF
              </a>
            </p>
          )}
          <TextField
            label="Address to use on pages"
            value={file.url}
            isReadOnly
            description="Paste it where a page asks for a link or a photo. It stays the same when you replace the file."
          />
        </section>

        <StaffForm
          id="replace-media"
          action={replaceMedia}
          className={`${styles.panel} ${styles.stack}`}
        >
          <h2>Replace the file</h2>
          <p>
            The new {file.kind === 'photo' ? 'photo' : 'PDF'} takes this one&apos;s place on every
            page below, at the same address, within a few minutes.
          </p>
          <input type="hidden" name="id" value={file.id} />
          <FilePicker
            name="file"
            kind={file.kind === 'photo' ? 'photo' : 'pdf'}
            label={file.kind === 'photo' ? 'Choose the new photo' : 'Choose the new PDF'}
            maxMegabytes={80}
            sendTo={`replace:${file.id}`}
            pending="Replaces it when you click Replace everywhere"
            required
          />
          <div>
            <SaveButton form="replace-media" label="Replace everywhere" busyLabel="Replacing…" />
          </div>
        </StaffForm>

        <StaffForm
          id="rename-media"
          action={renameMedia}
          className={`${styles.panel} ${styles.stack}`}
        >
          <h2>Name</h2>
          <input type="hidden" name="id" value={file.id} />
          <TextField
            label="Name"
            name="name"
            defaultValue={file.name}
            isRequired
            description="How it is found in the library"
          />
          <div>
            <SaveButton form="rename-media" label="Save name" variant="secondary" />
          </div>
        </StaffForm>
      </div>

      <aside className={styles.aside} aria-label="About this file">
        <section className={styles.panel}>
          <h2 className={styles.asideTitle}>Used on</h2>
          {file.usedOn.length > 0 ? (
            <ul className={styles.linkList}>
              {file.usedOn.map((use) => (
                <li key={use.href}>
                  <NextLink href={use.href}>{use.label}</NextLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`${styles.muted} ${styles.small}`}>
              Not used on any page or product yet.
            </p>
          )}
        </section>

        <StaffForm
          id="file-folder"
          action={moveMedia}
          className={`${styles.panel} ${styles.stack}`}
        >
          <h2 className={styles.asideTitle}>Folder</h2>
          <input type="hidden" name="ids" value={file.id} />
          <SelectField
            label="Keep it in"
            name="folderId"
            options={folders}
            defaultValue={file.folderId ?? ''}
            emptyLabel="No folder (top of the library)"
          />
          <div>
            <SaveButton form="file-folder" label="Move" busyLabel="Moving…" variant="secondary" />
          </div>
        </StaffForm>

        <section className={styles.panel}>
          <h2 className={styles.asideTitle}>Details</h2>
          <dl className={styles.facts}>
            <div>
              <dt>Size</dt>
              <dd>{sizeText(file.bytes)}</dd>
            </div>
            {file.width && file.height && (
              <div>
                <dt>Pixels</dt>
                <dd>
                  {file.width} × {file.height}
                </dd>
              </div>
            )}
            <div>
              <dt>Updated by</dt>
              <dd>{file.updatedBy}</dd>
            </div>
          </dl>
          <ul className={styles.linkList}>
            <li>
              <NextLink href={`/admin/log/?subject=media_file&subjectId=${file.id}`}>
                <HistoryIcon />
                History of changes
              </NextLink>
            </li>
          </ul>
          {file.sourceUrl && (
            <p className={`${styles.muted} ${styles.small}`}>
              Copied from{' '}
              <a href={file.sourceUrl} target="_blank" rel="noreferrer">
                the current site <ExternalIcon />
              </a>
            </p>
          )}
        </section>

        {file.usedOn.length === 0 && (
          <div className={`${styles.panel} ${styles.danger}`}>
            <StaffForm id="delete-media" action={deleteMedia}>
              <h2 className={styles.asideTitle}>Delete</h2>
              <input type="hidden" name="id" value={file.id} />
              <ConfirmButton
                label="Delete file"
                title={`Delete ${file.name}?`}
                confirm="Delete this file"
              >
                <p>It isn&apos;t used on any page or product, so nothing on the shop changes.</p>
              </ConfirmButton>
            </StaffForm>
          </div>
        )}
      </aside>
    </div>
  );
}
