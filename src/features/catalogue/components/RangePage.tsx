import Image from 'next/image';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import type { SampleOffer } from '@/api-client';
import { DetailsForm, SiteSurvey } from '@/features/contact';
import { PageBreadcrumbs } from '@/features/layout';
import { hasFilters, withoutFilter, type FacetCount, type ListingParams } from '@/features/search';
import { formatPrice } from '@/lib/format';
import { JsonLd } from '@/lib/JsonLd';
import { listingTarget } from '@/lib/listing-href';
import { collectionPageJsonLd } from '@/lib/seo';
import { ProductCard } from '@/ui/ProductCard/ProductCard';
import { VideoPlayer, youtubeId } from '@/ui/VideoPlayer/VideoPlayer';
import { productPath } from '@/lib/urls/keyword-map';
import { leadOrder } from '../lead-order';
import { curatedTargets } from '../listing-urls';
import type { RangeListing } from '../loaders.server';
import { offersSamples, rangeGallery, rangePhoto } from '../range-photos';
import { curatedPath, rangePath, type CuratedPage, type Range } from '../ranges';
import { ActiveFilters } from './ActiveFilters';
import { FilterForm } from './FilterForm';
import styles from './Listing.module.css';
import { Pagination } from './Pagination';
import { ProductGrid } from './ProductGrid';
import { RangeAfterword } from './RangeAfterword';
import { RangeGallery } from './RangeGallery';
import { RangeSlides } from './RangeSlides';
import { SamplesCard } from './SamplesCard';

interface RangePageProps {
  range: Range;
  curated?: CuratedPage;
  listing: RangeListing;
  params: ListingParams;
  // Shown under the header, before the products, like the pergola builders on /pergolas/.
  lead?: ReactNode;
  // The samples on offer, for each card's Order sample button.
  samples?: SampleOffer[];
}

const gbp = (amount: number) => formatPrice({ amount, currencyCode: 'GBP' });

function priceLine({ priceRange }: RangeListing): string | null {
  if (!priceRange) return null;
  if (priceRange.min === priceRange.max) return `Prices: ${gbp(priceRange.min)} inc. VAT`;
  return `Prices from ${gbp(priceRange.min)} to ${gbp(priceRange.max)} inc. VAT`;
}

const paragraphsOf = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

const productCount = (count: number) => `${count} ${count === 1 ? 'product' : 'products'}`;

// The "Type" filter only offers the kinds this range has its own pages for, such as porcelain
// and natural stone on paving.
function rangeFacets(facets: FacetCount[], range: Range): FacetCount[] {
  const kinds = new Set(range.curated.flatMap((page) => page.filters.type ?? []));
  return facets
    .map((facet) =>
      facet.id === 'type'
        ? { ...facet, values: facet.values.filter((value) => kinds.has(value.slug)) }
        : facet,
    )
    .filter((facet) => facet.values.length > 0);
}

export function RangePage({ range, curated, listing, params, lead, samples = [] }: RangePageProps) {
  const { result, inRange } = listing;
  const base = rangePath(range);
  const current = { ...params, filters: { ...params.filters, ...curated?.filters } };
  const targets = curatedTargets(range);
  const hrefWith = (change: Partial<ListingParams>) =>
    listingTarget(base, { ...current, ...change }, targets);
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: range.name, path: base },
    ...(curated ? [{ name: curated.name, path: curatedPath(range, curated) }] : []),
  ];
  const price = priceLine(listing);
  const video = youtubeId(range.video);
  const filtered = hasFilters(current.filters) || (params.sort ?? 'relevance') !== 'relevance';
  const ordered = leadOrder(result.hits, filtered ? [] : range.leadWith);
  const restHeading = range.restHeading && ordered.exact > 0 ? range.restHeading : null;
  const facets = rangeFacets(result.facets, range);
  const applied = facets.flatMap((facet) => facet.values.filter((v) => v.selected)).length;
  const photo = range.photo ?? { ...rangePhoto(range.slug), alt: '' };
  const gallery = (range.gallery.length > 0 ? range.gallery : rangeGallery(range.slug)).filter(
    (item) => item.photo.src !== photo.src,
  );
  // A made-to-order piece sits with the products as one more card, through to how it works.
  const bespokePhoto = gallery[0]?.photo ?? photo;
  const bespokeCard = range.bespoke && (
    <ProductCard
      href="#made-to-order"
      name={range.bespoke.heading}
      image={{ ...bespokePhoto, alt: bespokePhoto.alt || range.bespoke.heading }}
      price="Made to order"
      priceNote="to your design"
      badge="Custom"
      fit={range.cardPhotos}
    />
  );

  return (
    <article className={styles.rangePage}>
      <div className={styles.rangeTop}>
        <PageBreadcrumbs items={crumbs} />
        <header className={styles.rangeHeader}>
          <div className={styles.headerText}>
            {curated && <p className="eyebrow">{range.name}</p>}
            <h1>{curated?.h1 ?? range.h1}</h1>
            {paragraphsOf(curated?.intro ?? range.description ?? range.intro).map((paragraph) => (
              <p key={paragraph} className={styles.intro}>
                {paragraph}
              </p>
            ))}
            {price && <p className={styles.priceLine}>{price}</p>}
            <p className={styles.headerActions}>
              {range.headerAction && (
                <a href={range.headerAction.href} className="button">
                  {range.headerAction.label}
                </a>
              )}
              {inRange > 0 && (
                <a
                  href="#results-title"
                  className={range.headerAction ? 'button-secondary' : 'button'}
                >
                  View all products
                </a>
              )}
              {offersSamples(range.slug) && (
                <NextLink href="/samples/" className="button-secondary">
                  Order free samples
                </NextLink>
              )}
            </p>
          </div>
          <div className={styles.headerPhoto}>
            {range.slides?.length ? (
              <RangeSlides name={range.name} photos={range.slides} />
            ) : (
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="(min-width: 64rem) 55vw, 100vw"
                priority
              />
            )}
          </div>
        </header>
        {video && <VideoPlayer youtube={video} title={range.h1} />}
        {lead}
        {listing.stocked.length > 0 && (
          <nav aria-label={`More ${range.name.toLowerCase()}`} className={styles.curated}>
            <ul>
              <li>
                <NextLink href={base} aria-current={curated ? undefined : 'page'}>
                  All {range.name.toLowerCase()}
                </NextLink>
              </li>
              {listing.stocked.map((page) => (
                <li key={page.slug}>
                  <NextLink
                    href={curatedPath(range, page)}
                    aria-current={page.slug === curated?.slug ? 'page' : undefined}
                  >
                    {page.name}
                  </NextLink>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {inRange === 0 ? (
          <RangeGallery
            name={range.name}
            items={gallery}
            withEnquiry={!range.enquiry}
            samples={offersSamples(range.slug)}
          />
        ) : (
          <div className={styles.layout}>
            <FilterForm
              action={base}
              facets={facets}
              sort={params.sort ?? 'relevance'}
              applied={applied}
              curated={targets}
            />
            <section aria-labelledby="results-title" className={styles.results}>
              <div className={styles.resultsBar}>
                <h2 id="results-title" className={styles.resultsTitle}>
                  Products
                </h2>
                <p role="status" className={styles.total}>
                  {productCount(result.total)}
                </p>
              </div>
              <ActiveFilters
                facets={facets}
                removeHref={(facet, slug) =>
                  hrefWith({ filters: withoutFilter(current.filters, facet, slug), page: 1 })
                }
                clearHref={base}
              />
              {result.total === 0 ? (
                <p className={`frame ${styles.noMatch}`}>
                  No products match {hasFilters(current.filters) ? 'these filters' : 'yet'}.{' '}
                  <NextLink href={base}>Clear filters</NextLink>
                </p>
              ) : (
                <ProductGrid
                  products={ordered.hits}
                  label={curated?.h1 ?? range.h1}
                  eager={4}
                  byColour={{ offers: samples }}
                  fit={range.cardPhotos}
                  last={bespokeCard}
                  insert={
                    restHeading
                      ? {
                          after: ordered.exact,
                          content: <h3 className={styles.restHeading}>{restHeading}</h3>,
                          full: true,
                        }
                      : offersSamples(range.slug)
                        ? { after: 4, content: <SamplesCard /> }
                        : undefined
                  }
                />
              )}
              <Pagination
                page={result.page}
                pageCount={result.pageCount}
                hrefFor={(page) => hrefWith({ page })}
              />
            </section>
          </div>
        )}
      </div>

      {range.bespoke && (
        <section
          id="made-to-order"
          className={`frame ${styles.bespokeCard}`}
          aria-labelledby="bespoke-title"
        >
          <p className="eyebrow">Made to order</p>
          <h2 id="bespoke-title">{range.bespoke.heading}</h2>
          <p>{range.bespoke.text}</p>
          <p>
            <a href="#contact-form" className="button">
              {range.bespoke.action}
            </a>
          </p>
        </section>
      )}
      {inRange > 0 && range.gallery.length > 0 && (
        <RangeGallery name={range.name} items={range.gallery} withEnquiry={false} samples={false} />
      )}
      <RangeAfterword range={range} />
      <section className={`frame ${styles.message}`} aria-label="Send us a message">
        {range.closing && (
          <div className={styles.bespoke}>
            <p className="eyebrow">Made to order</p>
            {paragraphsOf(range.closing).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        )}
        {range.enquiry === 'site-survey' ? (
          <div className={styles.bespoke}>
            <p className="eyebrow">Made to order</p>
            <p>
              Every {range.name.toLowerCase().replace(/s$/, '')} is designed and built to your
              space. Book a free site survey and we&rsquo;ll visit, measure up and talk through the
              options with you.
            </p>
            <SiteSurvey productHandle="" productTitle={range.name} sizes={[]} />
          </div>
        ) : (
          <DetailsForm id="contact" />
        )}
      </section>
      <JsonLd
        data={collectionPageJsonLd(
          { name: curated?.h1 ?? range.h1, path: crumbs.at(-1)?.path ?? base },
          result.hits.map((hit) => ({ name: hit.title, path: productPath(hit.handle) })),
        )}
      />
    </article>
  );
}
