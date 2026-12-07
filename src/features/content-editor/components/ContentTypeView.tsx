import { Button } from '@/ui/Button/Button';
import { Badge, Notice, PageHeader, staffApi, staffStyles as styles } from '@/features/staff';
import { loadBuiltIn } from '../actions';
import { unsavedEntries } from '../live-content';
import { typeMeta } from '../type-meta';
import type { ContentTypeInfo } from '../types';
import { ContentList, type ContentView } from './ContentList';
import { NewEntryDialog } from './NewEntryDialog';
import { picksProducts, type Field } from '../fields';

interface Props {
  type: ContentTypeInfo;
  view: ContentView;
  message?: string;
  error?: string;
  // A part of the type shown as its own list, like Category pages within range pages.
  part?: {
    label: string;
    text: string;
    basePath: string;
    level?: string;
    includes: (key: string, kind: string | null) => boolean;
  };
}

export async function ContentTypeView({ type, view, message, error, part }: Props) {
  const { data: all = [] } = await (
    await staffApi()
  ).GET('/content/documents', {
    params: { query: { type: type.type } },
  });
  const documents = part ? all.filter((entry) => part.includes(entry.key, entry.kind)) : all;
  const live =
    type.singleton && all.length > 0
      ? []
      : unsavedEntries(
          type.type,
          all.map((document) => document.key),
        );
  const unsaved = part
    ? live.filter((entry) =>
        part.includes(entry.key, typeof entry.data.kind === 'string' ? entry.data.kind : null),
      )
    : live;
  const canAdd = !type.singleton || (all.length === 0 && live.length === 0);
  const { data: shop } = picksProducts(type.fields as Field[])
    ? await (await staffApi()).GET('/admin/products')
    : { data: undefined };
  const products = shop
    ?.map(({ handle, title }) => ({ handle, title }))
    .sort((a, b) => a.title.localeCompare(b.title));
  return (
    <>
      <PageHeader
        back={{ href: '/content/', label: 'Content' }}
        title={part?.label ?? type.label}
        description={part?.text ?? typeMeta(type.type).text}
        meta={type.locked && <Badge tone="brand">Only the owner publishes this</Badge>}
        actions={
          canAdd &&
          documents.length + unsaved.length > 0 && (
            <NewEntryDialog type={type} label={part?.label} products={products} />
          )
        }
      />
      <Notice message={message} error={error} />
      {unsaved.length > 1 && (
        <form action={loadBuiltIn} className={`${styles.panel} ${styles.loadAll}`}>
          <input type="hidden" name="type" value={type.type} />
          {part?.level && <input type="hidden" name="kind" value={part.level} />}
          <input type="hidden" name="list" value={part?.basePath ?? `/content/${type.type}/`} />
          <p>
            <strong>{unsaved.length} pages</strong> are on the site but not saved here yet. Load
            them all to edit them here. Nothing changes on the site.
          </p>
          <Button type="submit" variant="secondary">
            Load all {unsaved.length}
          </Button>
        </form>
      )}
      <ContentList
        type={type}
        basePath={part?.basePath}
        label={part?.label}
        documents={documents}
        unsaved={unsaved}
        view={view}
        products={products}
      />
    </>
  );
}
