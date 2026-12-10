import { Button } from '@/ui/Button/Button';
import { SelectField } from '@/ui/SelectField/SelectField';
import NextLink from 'next/link';
import {
  Badge,
  EyeIcon,
  HistoryIcon,
  RocketIcon,
  SaveBar,
  SaveButton,
  StaffForm,
  staffStyles as styles,
} from '@/features/staff';
import { londonLabel } from '@/lib/london-time';
import { saveContent } from '../actions';
import type { ProductChoice } from '../fields';
import type { ContentDocument, ContentRelease, ContentTypeInfo } from '../types';
import { ContentFields } from './ContentFields';
import { CONTENT_STATUS, savedAt } from './ContentList';
import { LivePreview } from './LivePreview';
import { PickPanel } from './PickPanel';
import { PickProvider } from './PickContext';
import { DeleteEntry } from './DeleteEntry';
import { EditorStudio } from './EditorStudio';
import { SectionPanel } from './SectionPanel';

const STATUS_TEXT = {
  draft: 'Not on the site yet.',
  published: 'Live on the site, matching this draft.',
  changed: 'The site shows the last published version, not these changes.',
} as const;

interface Props {
  document: ContentDocument;
  type: ContentTypeInfo;
  releases: ContentRelease[];
  // Set when this content has a page of its own, so it can be previewed beside the form.
  preview?: { livePath: string | null };
  products?: ProductChoice[];
}

function Publishing({ document, type, releases, preview }: Props) {
  const waitingIn = releases.find((release) =>
    release.items.some((item) => item.documentId === document.id),
  );
  const status = CONTENT_STATUS[document.status];
  return (
    <>
      <section className={styles.panel}>
        <h2 className={styles.asideTitle}>Status</h2>
        <div className={styles.stack}>
          <div>
            <Badge tone={status.tone}>{status.label}</Badge>
            <p className={`${styles.muted} ${styles.small}`}>{STATUS_TEXT[document.status]}</p>
          </div>
          <dl className={styles.facts}>
            <div>
              <dt>Last saved</dt>
              <dd>{savedAt(document.updatedAt)}</dd>
            </div>
            <div>
              <dt>By</dt>
              <dd>{document.updatedBy}</dd>
            </div>
            {document.publishedAt && (
              <div>
                <dt>Published</dt>
                <dd>{savedAt(document.publishedAt)}</dd>
              </div>
            )}
            {document.publishedBy && (
              <div>
                <dt>By</dt>
                <dd>{document.publishedBy}</dd>
              </div>
            )}
          </dl>
          {!type.canPublish && (
            <p className={`${styles.muted} ${styles.small}`}>
              {type.locked
                ? 'Only the owner publishes this wording.'
                : 'An editor publishes your draft.'}
            </p>
          )}
        </div>
      </section>

      {type.canPublish && (waitingIn || releases.length > 0) && (
        <section className={styles.panel}>
          <h2 className={styles.asideTitle}>Release</h2>
          {waitingIn ? (
            <p className={styles.small}>
              <RocketIcon className={styles.inlineIcon} />
              Waiting in{' '}
              <NextLink href="/content/releases/" className={styles.textLink}>
                {waitingIn.name}
              </NextLink>
              {waitingIn.publishAt
                ? `, going live ${londonLabel(waitingIn.publishAt)}.`
                : ', not scheduled yet.'}{' '}
              <span className={styles.muted}>
                It publishes whatever the draft says at that moment.
              </span>
            </p>
          ) : (
            <div className={styles.stack}>
              <SelectField
                label="Add to a release"
                name="releaseId"
                options={releases.map((release) => ({ value: release.id, label: release.name }))}
              />
              <Button type="submit" name="intent" value="release" variant="secondary">
                Save and add
              </Button>
            </div>
          )}
        </section>
      )}

      <section className={styles.panel}>
        <h2 className={styles.asideTitle}>More</h2>
        <ul className={styles.linkList}>
          {preview && (
            <li>
              <NextLink href={`/preview/${document.id}/`} target="_blank">
                <EyeIcon />
                Preview in a new tab
              </NextLink>
            </li>
          )}
          <li>
            <NextLink href={`/admin/log/?subject=content&subjectId=${document.id}`}>
              <HistoryIcon />
              History of changes
            </NextLink>
          </li>
        </ul>
      </section>

      {type.canPublish && (
        <section className={`${styles.panel} ${styles.danger}`}>
          <h2 className={styles.asideTitle}>Remove</h2>
          <div className={styles.stack}>
            {document.published && (
              <Button type="submit" name="intent" value="unpublish" variant="secondary">
                Take off the site
              </Button>
            )}
            {!type.singleton && (
              <DeleteEntry title={document.title} live={Boolean(document.published)} />
            )}
          </div>
        </section>
      )}
    </>
  );
}

const STUDIO_STATUS = {
  draft: 'Not on the site yet',
  published: 'Live, matching this draft',
  changed: 'Your draft differs from the live page',
} as const;

function Problems({ document }: Pick<Props, 'document'>) {
  if (document.problems.length === 0) return null;
  return (
    <div className={styles.problem}>
      <div>
        <strong>Before this can be published</strong>
        <ul>
          {document.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Main({ document, type, products }: Pick<Props, 'document' | 'type' | 'products'>) {
  return (
    <>
      {document.problems.length > 0 && (
        <div className={styles.problem}>
          <div>
            <strong>Before this can be published</strong>
            <ul>
              {document.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <section className={styles.panel} aria-label="Content">
        <PickPanel>
          <ContentFields
            key={document.updatedAt}
            fields={type.fields}
            data={document.draft}
            products={products}
          />
        </PickPanel>
      </section>

      <SaveBar saved={`Saved by ${document.updatedBy}, ${savedAt(document.updatedAt)}`}>
        <Button
          type="submit"
          name="intent"
          value="save"
          variant={type.canPublish ? 'secondary' : 'primary'}
        >
          Save draft
        </Button>
        {type.canPublish && (
          <Button type="submit" name="intent" value="publish">
            Save and publish
          </Button>
        )}
      </SaveBar>
    </>
  );
}

export function ContentEditor({ document, type, releases, preview, products }: Props) {
  const formId = `content-${document.id}`;
  const hidden = (
    <>
      <input type="hidden" name="id" value={document.id} />
      <input type="hidden" name="type" value={type.type} />
    </>
  );

  if (preview) {
    return (
      <StaffForm id={formId} action={saveContent} wide redrawOnSave={false} keepsDraft>
        <PickProvider>
          {hidden}
          <EditorStudio
            back={
              type.singleton
                ? { href: '/content/', label: 'Content' }
                : { href: `/content/${type.type}/`, label: type.label }
            }
            title={document.title}
            status={STUDIO_STATUS[document.status]}
            formId={formId}
            actions={
              <>
                <SaveButton
                  form={formId}
                  name="intent"
                  value="save"
                  label="Save draft"
                  variant={type.canPublish ? 'secondary' : 'primary'}
                />
                {type.canPublish && (
                  <SaveButton
                    form={formId}
                    name="intent"
                    value="publish"
                    label="Publish"
                    busyLabel="Publishing…"
                  />
                )}
              </>
            }
            preview={<LivePreview documentId={document.id} livePath={preview.livePath} />}
            tabs={[
              { id: 'sections', label: 'Sections' },
              { id: 'publishing', label: 'Publishing and history' },
            ]}
          >
            <div data-tab="sections">
              <Problems document={document} />
              <SectionPanel version={document.updatedAt}>
                <ContentFields
                  key={document.updatedAt}
                  fields={type.fields}
                  data={document.draft}
                  products={products}
                />
              </SectionPanel>
            </div>
            <div data-tab="publishing" className={styles.stack}>
              <Publishing document={document} type={type} releases={releases} preview={preview} />
            </div>
          </EditorStudio>
        </PickProvider>
      </StaffForm>
    );
  }

  return (
    <StaffForm id={formId} action={saveContent} className={styles.editor} redrawOnSave={false}>
      {hidden}
      <div className={styles.editorMain}>
        <Main document={document} type={type} products={products} />
      </div>
      <aside className={styles.aside} aria-label="Publishing">
        <Publishing document={document} type={type} releases={releases} preview={preview} />
      </aside>
    </StaffForm>
  );
}
