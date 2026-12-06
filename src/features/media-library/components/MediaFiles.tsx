import NextLink from 'next/link';
import { VisuallyHidden } from '@/ui/VisuallyHidden/VisuallyHidden';
import { DocumentIcon } from '@/features/staff';
import { shownUrl } from '../library-href';
import { KIND_LABEL, SELECTION_FORM, sizeText, type MediaSummary, type MediaView } from '../types';
import styles from './MediaLibrary.module.css';

interface Props {
  files: MediaSummary[];
  view: MediaView;
  // Shown when the files come from more than one folder, as in search results.
  folderOf?: (id: string | null) => string | undefined;
}

const updated = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Europe/London',
  }).format(new Date(iso));

const fileHref = (file: MediaSummary) => `/admin/media/${file.id}/`;

function Pick({ file }: { file: MediaSummary }) {
  return (
    <label className={styles.pick}>
      <input type="checkbox" name="ids" value={file.id} form={SELECTION_FORM} />
      <VisuallyHidden>Tick {file.name}</VisuallyHidden>
    </label>
  );
}

function Preview({ file, className }: { file: MediaSummary; className?: string }) {
  return file.kind === 'photo' ? (
    // eslint-disable-next-line @next/next/no-img-element -- staff thumbnails, never on the shop
    <img src={shownUrl(file)} alt="" className={className} loading="lazy" />
  ) : (
    <span className={className}>
      <DocumentIcon />
    </span>
  );
}

export function MediaFiles({ files, view, folderOf }: Props) {
  return view === 'boxes' ? (
    <ul className={styles.boxes}>
      {files.map((file) => (
        <li key={file.id} className={styles.box}>
          <Pick file={file} />
          <span className={`${styles.picture} ${file.kind === 'document' ? styles.pdf : ''}`}>
            {file.kind === 'photo' ? (
              // eslint-disable-next-line @next/next/no-img-element -- staff thumbnails, never on the shop
              <img src={shownUrl(file)} alt="" loading="lazy" />
            ) : (
              <DocumentIcon />
            )}
          </span>
          {file.kind === 'document' && <span className={styles.tag}>PDF</span>}
          <span className={styles.boxText}>
            <NextLink href={fileHref(file)} className={styles.boxName} title={file.name}>
              {file.name}
            </NextLink>
            <span className={styles.boxSub}>
              {folderOf?.(file.folderId) ??
                [
                  sizeText(file.bytes),
                  file.width && file.height && `${file.width} × ${file.height}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
            </span>
          </span>
        </li>
      ))}
    </ul>
  ) : (
    <ul className={styles.rows}>
      {files.map((file) => (
        <li key={file.id} className={styles.row}>
          <Pick file={file} />
          <Preview file={file} className={styles.rowThumb} />
          <span className={styles.rowText}>
            <NextLink href={fileHref(file)} className={styles.rowName}>
              {file.name}
            </NextLink>
            <span className={styles.rowSub}>
              {[
                folderOf?.(file.folderId),
                KIND_LABEL[file.kind],
                sizeText(file.bytes),
                file.width && file.height && `${file.width} × ${file.height}`,
                `Updated ${updated(file.updatedAt)} by ${file.updatedBy}`,
                file.sourceUrl && 'From the current site',
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
