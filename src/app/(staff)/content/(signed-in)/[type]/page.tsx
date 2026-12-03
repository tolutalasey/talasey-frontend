import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentTypeView, type ContentView } from '@/features/content-editor';
import { contentTypes } from '../types.server';

export const metadata: Metadata = { title: 'Content' };

const VIEWS: ContentView[] = ['all', 'published', 'changed', 'draft'];

interface Props {
  params: Promise<{ type: string }>;
  searchParams: Promise<{ show?: string; message?: string; error?: string }>;
}

export default async function ContentOfType({ params, searchParams }: Props) {
  const [{ type: name }, { show, message, error }] = await Promise.all([params, searchParams]);
  const type = (await contentTypes()).find((entry) => entry.type === name);
  if (!type) notFound();
  return (
    <ContentTypeView
      type={type}
      view={VIEWS.find((entry) => entry === show) ?? 'all'}
      message={message}
      error={error}
    />
  );
}
