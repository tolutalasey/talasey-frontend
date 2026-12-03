import { Badge, CreateMenu, Notice, PageHeader, staffApi } from '@/features/staff';
import { unsavedEntries } from '../live-content';
import { typeMeta } from '../type-meta';
import type { ContentTypeInfo } from '../types';
import { ContentList, NewContentForm, type ContentView } from './ContentList';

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
            <CreateMenu label="New entry">
              <NewContentForm type={type} />
            </CreateMenu>
          )
        }
      />
      <Notice message={message} error={error} />
      <ContentList
        type={type}
        basePath={part?.basePath}
        label={part?.label}
        documents={documents}
        unsaved={unsaved}
        view={view}
      />
    </>
  );
}
