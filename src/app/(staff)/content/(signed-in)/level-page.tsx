import { notFound } from 'next/navigation';
import {
  ContentTypeView,
  levelPage,
  pageLevel,
  type ContentView,
  type PageLevel,
} from '@/features/content-editor';
import { contentTypes } from './types.server';

const VIEWS: ContentView[] = ['all', 'published', 'changed', 'draft'];

interface Props {
  level: PageLevel;
  searchParams: Promise<{ show?: string; message?: string; error?: string }>;
}

export async function LevelPages({ level, searchParams }: Props) {
  const { show, message, error } = await searchParams;
  const type = (await contentTypes()).find((entry) => entry.type === 'range-page');
  if (!type) notFound();
  const page = levelPage(level);
  return (
    <ContentTypeView
      type={type}
      view={VIEWS.find((entry) => entry === show) ?? 'all'}
      message={message}
      error={error}
      part={{
        label: page.label ?? type.label,
        text: page.text ?? '',
        basePath: page.href ?? `/content/${type.type}/`,
        level,
        includes: (key, kind) => pageLevel(key, kind) === level,
      }}
    />
  );
}
