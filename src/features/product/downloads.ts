import type { ProductContent } from './content';

type Download = ProductContent['documents'][number];

// The product's own documents, then the Knowledge Hub ones linked to it, each file once.
export function withDownloads(content: ProductContent, linked: Download[]): ProductContent {
  const seen = new Set(content.documents.map((document) => document.url));
  const added = linked.filter((document) => {
    if (seen.has(document.url)) return false;
    seen.add(document.url);
    return true;
  });
  return { ...content, documents: [...content.documents, ...added] };
}
