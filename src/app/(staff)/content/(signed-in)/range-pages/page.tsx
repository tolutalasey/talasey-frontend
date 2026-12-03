import type { Metadata } from 'next';
import { LevelPages } from '../level-page';

export const metadata: Metadata = { title: 'Range pages' };

interface Props {
  searchParams: Promise<{ show?: string; message?: string; error?: string }>;
}

export default function Page({ searchParams }: Props) {
  return <LevelPages level="range" searchParams={searchParams} />;
}
