import type { z } from 'zod';
import {
  getProductsByHandle,
  getRangeListing,
  getRanges,
  rangeFromContent,
  RangePage,
  withCurrentSiteWords,
} from '@/features/catalogue';
import {
  BrandStory,
  brandViewFor,
  GuidePage,
  guideViewFor,
  ProjectStory,
  projectViewFor,
  storedGuideSchema,
  storedPageSchema,
  storedProjectSchema,
} from '@/features/content';
import {
  fenceBuilderPath,
  fenceBuilderSchema,
  FenceProduct,
  getFenceCatalogue,
} from '@/features/fencing';
import { getPergolaPreview, PergolaProduct, pergolaContentSchema } from '@/features/pergola';
import { getLatestNews, homeContentSchema, HomePage, seasonalBlockFor } from '@/features/home';
import { plainPageSchema, PlainPageView } from '@/features/pages';
import { ProductFinderPage, toFinder } from '@/features/product-finder';
import { parseListingParams } from '@/features/search';
import { NotReady } from './NotReady';

const words = (key: PropertyKey) =>
  typeof key === 'number'
    ? `item ${key + 1}`
    : String(key)
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .toLowerCase();

// "gallery › item 6 › photo needs filling in", never the checker's own wording.
const problemsOf = (error: z.ZodError) => [
  ...new Set(
    error.issues.map((issue) =>
      issue.path.length > 0
        ? `${issue.path.map(words).join(' › ')} needs filling in`
        : 'Some required boxes are still empty',
    ),
  ),
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const waitingForPhoto = (item: unknown) =>
  isRecord(item) &&
  'photo' in item &&
  !(isRecord(item.photo) && typeof item.photo.src === 'string' && item.photo.src);

// A list item whose photo hasn't been sent yet is left out until the draft is saved, so the
// preview keeps showing the page instead of a list of missing boxes.
function withoutWaitingItems(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.filter((item) => !waitingForPhoto(item)).map(withoutWaitingItems);
  }
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, withoutWaitingItems(inner)]),
  );
}

interface Props {
  type: string;
  data: unknown;
}

// A draft drawn by the same components and with the same products as the real page.
export async function PreviewPage({ type, data: draft }: Props) {
  const data = withoutWaitingItems(draft);
  switch (type) {
    case 'home': {
      const parsed = homeContentSchema.safeParse(data);
      if (!parsed.success) return <NotReady problems={problemsOf(parsed.error)} />;
      const content = parsed.data;
      const [featured, ranges, news] = await Promise.all([
        getProductsByHandle(content.products),
        getRanges(),
        getLatestNews(),
      ]);
      return (
        <HomePage
          content={content}
          season={seasonalBlockFor(content, new Date())}
          featured={featured}
          news={news}
          rangeNames={ranges.map((range) => range.name)}
        />
      );
    }
    case 'guide': {
      const parsed = storedGuideSchema.safeParse(data);
      if (!parsed.success) return <NotReady problems={problemsOf(parsed.error)} />;
      return <GuidePage {...await guideViewFor(parsed.data)} />;
    }
    case 'brand-page': {
      const parsed = storedPageSchema.safeParse(data);
      if (!parsed.success) return <NotReady problems={problemsOf(parsed.error)} />;
      return <BrandStory {...await brandViewFor(parsed.data)} />;
    }
    case 'project-page': {
      const parsed = storedProjectSchema.safeParse(data);
      if (!parsed.success) return <NotReady problems={problemsOf(parsed.error)} />;
      return <ProjectStory {...await projectViewFor(parsed.data)} />;
    }
    case 'range-page': {
      const parsed = rangeFromContent(data);
      if (!parsed.success) return <NotReady problems={problemsOf(parsed.error)} />;
      const params = parseListingParams({});
      const range = withCurrentSiteWords(parsed.data);
      const listing = await getRangeListing(range, params);
      return <RangePage range={range} listing={listing} params={params} />;
    }
    case 'fence-builder': {
      const parsed = fenceBuilderSchema.safeParse(data);
      if (!parsed.success) return <NotReady problems={problemsOf(parsed.error)} />;
      return (
        <div className="container">
          <FenceProduct
            builder={parsed.data}
            catalogue={await getFenceCatalogue(parsed.data)}
            startStyle={0}
            title={parsed.data.name}
            subtitle={parsed.data.intro}
            photos={null}
            singlePath={fenceBuilderPath(parsed.data)}
          />
        </div>
      );
    }
    case 'pergola-builder': {
      const parsed = pergolaContentSchema.safeParse(data);
      if (!parsed.success) return <NotReady problems={problemsOf(parsed.error)} />;
      return (
        <div className="container">
          <PergolaProduct
            {...await getPergolaPreview(parsed.data)}
            title={`${parsed.data.range} Pergola`}
            subtitle={parsed.data.intro}
          />
        </div>
      );
    }
    case 'page': {
      const parsed = plainPageSchema.safeParse(data);
      if (!parsed.success) return <NotReady problems={problemsOf(parsed.error)} />;
      return <PlainPageView page={parsed.data} />;
    }
    case 'product-finder': {
      const finder = toFinder(data);
      if (!finder) return <NotReady problems={['Every question needs at least two answers']} />;
      return (
        <ProductFinderPage finder={finder} answers={{ chosen: {}, areaM2: null }} results={null} />
      );
    }
    default:
      return <NotReady problems={[]} />;
  }
}
