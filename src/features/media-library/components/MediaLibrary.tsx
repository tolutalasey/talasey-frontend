import Form from 'next/form';
import NextLink from 'next/link';
import { Button } from '@/ui/Button/Button';
import { TextField } from '@/ui/TextField/TextField';
import { VisuallyHidden } from '@/ui/VisuallyHidden/VisuallyHidden';
import {
  CreateDialog,
  EmptyState,
  FilePicker,
  FolderIcon,
  GridIcon,
  ImageIcon,
  ListIcon,
  pageOf,
  Pager,
  SearchAsYouType,
  SearchIcon,
  StaffForm,
  staffStyles,
} from '@/features/staff';
import { addMedia, moveOldSiteFiles } from '../actions';
import { childrenOf, folderChoices, pathOf } from '../folders';
import { LIBRARY, libraryHref, type LibraryPlace } from '../library-href';
import type { MediaFolder, MediaKind, MediaSummary, OldSiteProgress } from '../types';
import styles from './MediaLibrary.module.css';
import { MediaFiles } from './MediaFiles';
import { SelectionBar } from './SelectionBar';

interface Props {
  files: MediaSummary[];
  folders: MediaFolder[];
  place: LibraryPlace;
  oldSite: OldSiteProgress | null;
}

const PAGE_SIZE = 60;

const KINDS: { value?: MediaKind; label: string }[] = [
  { label: 'All' },
  { value: 'photo', label: 'Photos' },
  { value: 'document', label: 'PDFs' },
];

const VIEWS = [
  { value: 'boxes', label: 'Show as boxes', Icon: GridIcon },
  { value: 'list', label: 'Show as a list', Icon: ListIcon },
] as const;

export function AddMediaMenu({ folder, back }: { folder?: MediaFolder; back: string }) {
  return (
    <CreateDialog
      label="Add a file"
      title="Add a file"
      eyebrow="Media library"
      description={folder ? `It goes in ${folder.name}.` : 'It goes at the top of the library.'}
      form="add-media"
      submitLabel={folder ? `Add to ${folder.name}` : 'Add to the library'}
      busyLabel="Adding…"
      noun="file"
      icon={<ImageIcon />}
    >
      <StaffForm id="add-media" action={addMedia} className={staffStyles.stack}>
        <input type="hidden" name="back" value={back} />
        {folder && <input type="hidden" name="folderId" value={folder.id} />}
        <FilePicker
          name="file"
          kind="photo-or-pdf"
          label="Add a photo or PDF"
          maxMegabytes={80}
          sendTo="media"
          hint="Photos are made smaller for the web."
          pending="Added when you click Add"
          required
        />
        <TextField label="Name" name="name" description="Leave empty to use the file's own name" />
      </StaffForm>
    </CreateDialog>
  );
}

export function MediaLibrary({ files, folders, place, oldSite }: Props) {
  const { folder: folderId, kind, search, view = 'boxes' } = place;
  const searching = Boolean(search);
  const subfolders = searching ? [] : childrenOf(folders, folderId ?? null);
  const page = pageOf(place.page ? String(place.page) : undefined, files.length, PAGE_SIZE);
  const shown = files.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const here = { ...place, page };
  const paths = new Map(folders.map((folder) => [folder.id, pathOf(folders, folder.id)]));
  const folderOf = searching
    ? (id: string | null) => (id ? (paths.get(id) ?? 'Folder') : 'Top of the library')
    : undefined;
  const nothing = files.length === 0 && subfolders.length === 0;

  return (
    <>
      {oldSite && !folderId && (oldSite.left > 0 || oldSite.failed.length > 0) && (
        <OldSitePanel progress={oldSite} />
      )}
      <section className={`${staffStyles.panel} ${staffStyles.flush}`} aria-label="Files">
        <div className={staffStyles.toolbar}>
          <nav aria-label="Show" className={staffStyles.tabs}>
            {KINDS.map(({ value, label }) => (
              <NextLink
                key={label}
                href={libraryHref({ ...place, page: 1, kind: value })}
                aria-current={kind === value ? 'page' : undefined}
              >
                {label}
              </NextLink>
            ))}
          </nav>
          <div className={styles.toolEnd}>
            <Form
              action={LIBRARY}
              role="search"
              replace
              scroll={false}
              className={staffStyles.search}
            >
              {kind && <input type="hidden" name="kind" value={kind} />}
              {view === 'list' && <input type="hidden" name="view" value="list" />}
              <SearchIcon />
              <SearchAsYouType
                name="search"
                defaultValue={search}
                placeholder="Search every folder"
                aria-label="Find a file"
              />
            </Form>
            <nav aria-label="Show as" className={styles.views}>
              {VIEWS.map(({ value, label, Icon }) => (
                <NextLink
                  key={value}
                  href={libraryHref({ ...here, view: value })}
                  aria-current={view === value ? 'page' : undefined}
                  title={label}
                >
                  <Icon />
                  <VisuallyHidden>{label}</VisuallyHidden>
                </NextLink>
              ))}
            </nav>
          </div>
        </div>

        {nothing ? (
          <div className={styles.empty}>
            <EmptyState
              icon={searching ? <SearchIcon /> : <FolderIcon />}
              title={searching ? 'No files match' : 'This folder is empty'}
            >
              {searching
                ? 'Check the spelling, or search for part of the name.'
                : 'Add a file with the button at the top, or tick files elsewhere and move them here.'}
            </EmptyState>
          </div>
        ) : (
          <>
            {subfolders.length > 0 && (
              <div className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2>Folders</h2>
                  <span>{subfolders.length}</span>
                </div>
                <ul className={styles.folders}>
                  {subfolders.map((each) => (
                    <li key={each.id} className={styles.folder}>
                      <span className={styles.folderIcon}>
                        <FolderIcon />
                      </span>
                      <span className={styles.folderText}>
                        <NextLink
                          href={libraryHref({ folder: each.id, view })}
                          className={styles.folderName}
                          title={each.name}
                        >
                          {each.name}
                        </NextLink>
                        <span className={styles.folderCount}>{countText(each)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {files.length > 0 && (
              <div className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2>{searching ? `Matching "${search}"` : 'Files'}</h2>
                  <span>
                    {files.length} {files.length === 1 ? 'file' : 'files'}
                  </span>
                </div>
                <MediaFiles files={shown} view={view} folderOf={folderOf} />
                <Pager
                  page={page}
                  pageSize={PAGE_SIZE}
                  total={files.length}
                  href={(next) => libraryHref({ ...place, page: next })}
                />
              </div>
            )}
          </>
        )}
      </section>
      <SelectionBar
        folders={folderChoices(folders)}
        currentFolder={searching ? undefined : folderId}
      />
    </>
  );
}

const countText = (folder: MediaFolder) =>
  [
    `${folder.files} ${folder.files === 1 ? 'file' : 'files'}`,
    folder.folders > 0 && `${folder.folders} ${folder.folders === 1 ? 'folder' : 'folders'}`,
  ]
    .filter(Boolean)
    .join(' · ');

function OldSitePanel({ progress }: { progress: OldSiteProgress }) {
  return (
    <form action={moveOldSiteFiles} className={`${staffStyles.panel} ${staffStyles.stack}`}>
      <h2>Files still on the current site</h2>
      <p>
        {progress.left > 0
          ? `${progress.left} photos and PDFs on our pages still load from talasey.co.uk. Copy them into the library before the old site is switched off. The pages keep looking the same.`
          : 'Everything has been copied, apart from the files below.'}
      </p>
      {progress.failed.length > 0 && (
        <details>
          <summary>{progress.failed.length} could not be copied</summary>
          <ul className={staffStyles.small}>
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
