import { TrustStrip, type TrustPoint } from '@/ui/TrustStrip/TrustStrip';
import type { SearchRecord } from '@/features/search';
import type { HomeContent, SeasonalBlock as Block } from '../content';
import { ClosingBlock } from './ClosingBlock';
import { FeaturedProducts } from './FeaturedProducts';
import { HomeHero } from './HomeHero';
import { LatestNews, type NewsItem } from './LatestNews';
import { PlanningSteps } from './PlanningSteps';
import { SamplesBlock } from './SamplesBlock';
import { SeasonalBlock } from './SeasonalBlock';
import { TileSection } from './TileSection';
import styles from './HomeSections.module.css';
import { WhyTalasey } from './WhyTalasey';

export interface HomePageProps {
  content: HomeContent;
  season: Block | null;
  featured: SearchRecord[];
  news: NewsItem[];
}

const ICONS = ['truck', 'samples', 'ruler', 'chat'] as const;

// The icons stay in their places; the words and links come from /content.
const reasonsOf = (content: HomeContent): TrustPoint[] =>
  content.trustPoints.map((point, index) => ({
    ...point,
    href: point.href || undefined,
    icon: ICONS[index % ICONS.length] ?? 'truck',
  }));

// In the order of the designer's homepage, with the shop's own sections kept where they were.
export function HomePage({ content, season, featured, news }: HomePageProps) {
  return (
    <div className={styles.home}>
      <HomeHero content={content} />
      {!content.hideTrust && (
        <TrustStrip points={reasonsOf(content)} label="Why buy from Talasey" look="centred" />
      )}
      {!content.hideProjects && (
        <div className={`${styles.band} ${styles.stoneBand}`}>
          <TileSection
            id="projects-title"
            eyebrow={content.projectsEyebrow}
            heading={content.projectsHeading}
            intro={content.projectsIntro}
            tiles={content.projectTiles}
          />
        </div>
      )}
      {!content.hideWhy && <WhyTalasey {...content} />}
      {!content.hideCollections && (
        <TileSection
          id="collections-title"
          eyebrow={content.collectionsEyebrow}
          heading={content.collectionsHeading}
          intro={content.collectionsIntro}
          tiles={content.collections}
          overlaid
        />
      )}
      {!content.hideFeatured && (
        <FeaturedProducts
          eyebrow={content.featuredEyebrow}
          heading={content.featuredHeading}
          action={content.featuredAction}
          products={featured}
        />
      )}
      {!content.hideSteps && <PlanningSteps {...content} />}
      {season && !content.hideSeason && (
        <SeasonalBlock block={season} eyebrow={content.seasonEyebrow} />
      )}
      {!content.hideNews && (
        <LatestNews
          eyebrow={content.newsEyebrow}
          heading={content.newsHeading}
          intro={content.newsIntro}
          action={content.newsAction}
          items={news}
        />
      )}
      {!content.hideSamples && <SamplesBlock {...content} />}
      {!content.hideClosing && <ClosingBlock {...content} />}
    </div>
  );
}
