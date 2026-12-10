import { expect, test } from '@playwright/test';
import { indexablePages } from './pages.ts';

// How quickly the deployed site answers shoppers (ADR 0043 in the backend docs). The page frame must start arriving
// within FIRST_BYTE_MS and the whole page within WHOLE_PAGE_MS. The time a tiny file takes from
// the same place is taken off first, so the distance between this test and the site doesn't count.
// Only run after a deploy, against BASE_URL: a local build has neither Vercel nor the real API.
const FIRST_BYTE_MS = 300;
const WHOLE_PAGE_MS = 800;
const TRIES = 5;

const pages = [
  ...indexablePages,
  { name: 'search', path: '/search/?q=porcelain' },
  { name: 'privacy policy', path: '/privacy-policy/' },
];

interface Timing {
  firstByte: number;
  whole: number;
}

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

async function timed(url: string): Promise<Timing> {
  const start = performance.now();
  const response = await fetch(url, { cache: 'no-store', redirect: 'manual' });
  const firstByte = performance.now() - start;
  await response.arrayBuffer();
  return { firstByte, whole: performance.now() - start };
}

// Asked for once to warm up, then the middle of several tries, so one slow hop doesn't fail it.
async function typical(url: string): Promise<Timing> {
  await timed(url);
  const tries: Timing[] = [];
  for (let attempt = 0; attempt < TRIES; attempt += 1) tries.push(await timed(url));
  return {
    firstByte: median(tries.map((each) => each.firstByte)),
    whole: median(tries.map((each) => each.whole)),
  };
}

test.describe('speed of the deployed site', () => {
  test.skip(!process.env.BASE_URL, 'Runs against a deployed site only');
  // One page at a time, so the tries don't slow each other down.
  test.describe.configure({ mode: 'default' });

  let distance = 0;

  test.beforeAll(async ({ baseURL }) => {
    distance = (await typical(new URL('/robots.txt', baseURL).href)).whole;
  });

  for (const { name, path } of pages) {
    test(`${name} (${path}) answers quickly`, async ({ baseURL }) => {
      const { firstByte, whole } = await typical(new URL(path, baseURL).href);
      const page = {
        firstByte: Math.round(firstByte - distance),
        whole: Math.round(whole - distance),
      };
      test.info().annotations.push({
        type: 'speed',
        description: `first byte ${page.firstByte} ms, whole page ${page.whole} ms`,
      });
      expect(page.firstByte, 'the page frame starts arriving').toBeLessThanOrEqual(FIRST_BYTE_MS);
      expect(page.whole, 'the whole page has arrived').toBeLessThanOrEqual(WHOLE_PAGE_MS);
    });
  }
});
