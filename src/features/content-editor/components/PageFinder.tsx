import 'server-only';
import { staffApi } from '@/features/staff';
import { liveEntries } from '../live-content';
import type { ContentTypeInfo } from '../types';
import { PageFinderSearch, type FoundPage } from './PageFinderSearch';

// Every page in the admin by name, saved or still as the site shows it, so nobody has to
// click through the site to find what to change.
export async function PageFinder({ types }: { types: ContentTypeInfo[] }) {
  const { data: documents = [] } = await (
    await staffApi()
  ).GET('/content/documents', {
    params: { query: {} },
  });
  // Each product's words are found through its product, so they don't show here as well.
  const label = new Map(
    types.filter((type) => type.type !== 'product-extras').map((type) => [type.type, type.label]),
  );
  const saved: FoundPage[] = documents
    .filter((document) => label.has(document.type))
    .map((document) => ({
      title: document.title,
      kind: label.get(document.type) ?? '',
      href: `/content/edit/${document.id}/`,
    }));
  const savedKeys = new Set(documents.map((document) => `${document.type}/${document.key}`));
  const live: FoundPage[] = types
    .filter((type) => label.has(type.type))
    .flatMap((type) =>
      type.singleton
        ? []
        : liveEntries(type.type)
            .filter((entry) => !savedKeys.has(`${type.type}/${entry.key}`))
            .map((entry) => ({
              title: entry.title,
              kind: type.label,
              live: { type: type.type, key: entry.key },
            })),
    );
  return <PageFinderSearch pages={[...saved, ...live]} />;
}
