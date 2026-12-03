import Form from 'next/form';
import NextLink from 'next/link';
import { Button } from '@/ui/Button/Button';
import { TextField } from '@/ui/TextField/TextField';
import {
  Badge,
  CreateMenu,
  DocumentIcon,
  EmptyState,
  ImageIcon,
  SearchIcon,
  staffStyles as styles,
} from '@/features/staff';
import { addMedia, moveOldSiteFiles } from '../actions';
import {
  KIND_LABEL,
  sizeText,
  type MediaKind,
  type MediaSummary,
  type OldSiteProgress,
} from '../types';

interface Props {
  files: MediaSummary[];
  kind?: MediaKind;
  search?: string;
  oldSite: OldSiteProgress | null;
}

const updated = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Europe/London',
  }).format(new Date(iso));

export function AddMediaMenu() {
  return (
    <CreateMenu label="Add a file">
      <form action={addMedia} encType="multipart/form-data" className={styles.stack}>
        <label htmlFor="media-file">Photo (JPEG, PNG, WebP) or PDF, up to 25 MB</label>
        <input
          id="media-file"
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          required
        />
        <TextField label="Name" name="name" description="Leave empty to use the file's own name" />
        <Button type="submit">Add to the library</Button>
      </form>
    </CreateMenu>
  );
}

export function MediaLibrary({ files, kind, search, oldSite }: Props) {
  const href = (next?: MediaKind) => {
    const params = new URLSearchParams({ ...(next && { kind: next }), ...(search && { search }) });
    return `/admin/media/${params.size ? `?${params}` : ''}`;
  };
  return (
    <>
      {oldSite && (oldSite.left > 0 || oldSite.failed.length > 0) && (
        <OldSitePanel progress={oldSite} />
      )}
      <section className={`${styles.panel} ${styles.flush}`} aria-label="Files">
        <div className={styles.toolbar}>
          <nav aria-label="Show" className={styles.tabs}>
            <NextLink href={href()} aria-current={!kind ? 'page' : undefined}>
              All
            </NextLink>
            {(Object.keys(KIND_LABEL) as MediaKind[]).map((each) => (
              <NextLink
                key={each}
                href={href(each)}
                aria-current={kind === each ? 'page' : undefined}
              >
                {each === 'photo' ? 'Photos' : 'PDFs'}
              </NextLink>
            ))}
          </nav>
          <Form action="/admin/media/" role="search" className={styles.search}>
            {kind && <input type="hidden" name="kind" value={kind} />}
            <SearchIcon />
            <input
              name="search"
              defaultValue={search}
              placeholder="File name"
              aria-label="Find a file"
            />
          </Form>
        </div>
        {files.length === 0 ? (
          <EmptyState
            icon={search ? <SearchIcon /> : <ImageIcon />}
            title={search ? 'No files match' : 'No files yet'}
          >
            {search
              ? 'Check the spelling, or search for part of the name.'
              : 'Add one with the button at the top. Photos and PDFs uploaded on any page also land here.'}
          </EmptyState>
        ) : (
          <ul className={styles.list}>
            {files.map((file) => (
              <li key={file.id} className={styles.listRow}>
                {file.kind === 'photo' ? (
                  // eslint-disable-next-line @next/next/no-img-element -- staff thumbnails, never on the shop
                  <img src={file.url} alt="" className={styles.thumb} loading="lazy" />
                ) : (
                  <span className={styles.thumb}>
                    <DocumentIcon />
                  </span>
                )}
                <span className={styles.listMain}>
                  <NextLink href={`/admin/media/${file.id}/`} className={styles.listTitle}>
                    {file.name}
                  </NextLink>
                  <span className={styles.listSub}>
                    {KIND_LABEL[file.kind]} · {sizeText(file.bytes)}
                    {file.width && file.height ? ` · ${file.width} × ${file.height}` : ''} · Updated{' '}
                    {updated(file.updatedAt)} by {file.updatedBy}
                  </span>
                </span>
                <span className={styles.listEnd}>
                  {file.sourceUrl && <Badge tone="neutral">From the current site</Badge>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function OldSitePanel({ progress }: { progress: OldSiteProgress }) {
  return (
    <form action={moveOldSiteFiles} className={`${styles.panel} ${styles.stack}`}>
      <h2>Files still on the current site</h2>
      <p>
        {progress.left > 0
          ? `${progress.left} photos and PDFs on our pages still load from talasey.co.uk. Copy them into the library before the old site is switched off. The pages keep looking the same.`
          : 'Everything has been copied, apart from the files below.'}
      </p>
      {progress.failed.length > 0 && (
        <details>
          <summary>{progress.failed.length} could not be copied</summary>
          <ul className={styles.small}>
            {progress.failed.map((failure) => (
              <li key={failure.url}>
                {failure.url}: {failure.problem}
              </li>
            ))}
          </ul>
          <label>
            <input type="checkbox" name="retry" /> Try these again
          </label>
        </details>
      )}
      <div>
        <Button type="submit" variant="secondary">
          Copy them into the library
        </Button>
      </div>
    </form>
  );
}
