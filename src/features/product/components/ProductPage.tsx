import type { Product, ProductVariant, SampleOffer } from '@/api-client';
import type { StockStatusProps } from '@/ui/StockStatus/StockStatus';
import type { ReactNode } from 'react';
import { TrustStrip } from '@/ui/TrustStrip/TrustStrip';
import { TruckIcon } from '@/ui/icons';
import { PageBreadcrumbs } from '@/features/layout';
import { trustPoints } from '@/lib/trust-points';
import { DetailsForm } from '@/features/contact';
import { ProductSamples } from '@/features/samples';
import type { BreadcrumbItem } from '@/lib/seo';
import type { SalesProfile } from '@/lib/sold-as';
import type { ProductContent, ProductPhoto } from '../content';
import type { PackPricing } from '../pricing';
import { colourComesIn, type OptionGroup } from '../selection';
import { toSearchRecord } from '@/features/search';
import { colourPhoto } from '../gallery';
import { ColourSwitch } from './ColourSwitch';
import { OptionPicker } from './OptionPicker';
import { PackContents } from './PackContents';
import { PriceSummary } from './PriceSummary';
import { ProductFacts } from './ProductFacts';
import styles from './ProductPage.module.css';
import { ProductPhotos } from './ProductPhotos';
import { ProductActions } from './ProductActions';
import { FeaturesBox } from './FeaturesBox';
import { ProductIntro } from './ProductIntro';

export interface ProductPageProps {
  product: Product;
  variant: ProductVariant | null;
  brand: string | null;
  breadcrumbs: BreadcrumbItem[];
  photos: ProductPhoto[];
  pricing: PackPricing | null;
  stock: StockStatusProps;
  options: OptionGroup[];
  content: ProductContent;
  profile: SalesProfile;
  samples: SampleOffer[];
  path: string;
  // The purchase area: the basket form, or what to do instead for made-to-measure products.
  children?: ReactNode;
  // Takes the place of the photos and purchase area, for products bought through a builder.
  top?: ReactNode;
  // Template 3: priced after a site survey, so no price, stock or delivery line.
  enquiryOnly?: boolean;
  // Downloads and videos for the product, under the details.
  resources?: ReactNode;
  // Products shown under the details, such as others from the same range.
  related?: ReactNode;
  // On a colour's own page: that colour, and the page for each of the product's colours.
  colour?: string | null;
  colourPaths?: Record<string, string>;
  // The product and the options chosen, sent with stockist and installer enquiries.
  spec?: string;
  // The range's own name for the heading, so a colour's page keeps it, like Anno Lite Porcelain
  // Paving; the colour shows beside the colour choice.
  heading?: string;
  // On the range's own address, before a colour is chosen: the range's words, not a colour's.
  opening?: boolean;
}

export function ProductPage({
  product,
  variant,
  brand,
  breadcrumbs,
  photos,
  pricing,
  stock,
  options,
  content,
  profile,
  samples,
  path,
  children,
  top,
  enquiryOnly = false,
  resources,
  related,
  colour = null,
  colourPaths,
  spec,
  heading,
  opening = false,
}: ProductPageProps) {
  const range = breadcrumbs.length > 2 ? breadcrumbs[1]?.name : null;
  // On a colour's own page the colours show as photo swatches instead of plain buttons.
  const swatches =
    colour && colourPaths
      ? toSearchRecord(product).colours.flatMap(({ name, image }) =>
          colourPaths[name]
            ? [
                {
                  name,
                  image:
                    product.options.find((option) => option.title === 'Colour')?.swatches?.[name] ??
                    image ??
                    colourPhoto(content.photos, product.handle, name),
                  href: colourPaths[name],
                  faded: Boolean(variant) && !colourComesIn(product, name, variant?.options ?? {}),
                },
              ]
            : [],
        )
      : [];
  const pickedBesidesColour = Object.entries(variant?.options ?? {})
    .flatMap(([title, value]) => (title === 'Colour' ? [] : [value]))
    .join(', ');
  const pickers =
    swatches.length > 0 ? options.filter((group) => group.title !== 'Colour') : options;
  const colourWords = colour
    ? content.colours.find((entry) => entry.colour.toLowerCase() === colour.toLowerCase())
    : undefined;
  const features =
    !opening && colourWords?.features.length ? colourWords.features : content.features;
  // The categories under the name, leaving out the range already shown above it and repeats that
  // differ only in capitals, such as "Garden furniture" and "Garden Furniture".
  const seen = new Set([(range ?? brand ?? '').toLowerCase()]);
  const tags = product.categories
    .map((category) => category.name)
    .filter((name) => !seen.has(name.toLowerCase()) && seen.add(name.toLowerCase()));
  return (
    <>
      <article className={styles.product}>
        <PageBreadcrumbs items={breadcrumbs} />
        {top ?? (
          <div className={styles.top}>
            <div className={`frame ${styles.media}`}>
              <ProductPhotos photos={photos} name={product.title} />
              {photos.length > 0 && samples.length > 0 && (
                <span className={`sticker ${styles.sticker}`} aria-hidden="true">
                  Free samples
                </span>
              )}
            </div>
            <div className={`frame ${styles.buy}`}>
              {(range ?? brand) && <p className="eyebrow">{range ?? brand}</p>}
              <h1>{heading ?? product.title}</h1>
              {product.subtitle && <p className={styles.subtitle}>{product.subtitle}</p>}
              <ProductIntro
                description={
                  (!opening && colourWords?.description) ||
                  content.description ||
                  product.description
                }
                subtitle={product.subtitle}
                tags={tags}
              />
              <ProductActions
                title={product.title}
                handle={product.handle}
                path={path}
                hasSamples={samples.length > 0}
                spec={spec}
              />
              {enquiryOnly ? (
                <p className={styles.subtitle}>
                  Designed and built to order. Every one is priced individually after a free site
                  survey.
                </p>
              ) : (
                <PriceSummary
                  pricing={pricing}
                  stock={stock}
                  unit={profile.unit.one}
                  from={product.madeToMeasure}
                />
              )}
              {swatches.length > 0 && (
                <ColourSwitch
                  colours={swatches}
                  current={colour ?? undefined}
                  picked={pickedBesidesColour}
                />
              )}
              {pickers.length > 0 && (
                <OptionPicker groups={pickers} path={path} colourPaths={colourPaths} />
              )}
              <PackContents items={variant?.packContents ?? []} />
              {children}
              <ProductSamples offers={samples} />
              {!enquiryOnly && product.sellOnline && (
                <p className={styles.delivery}>
                  <TruckIcon width={22} height={22} />
                  <span>
                    <strong>Delivery on a day you choose.</strong> Book the day at checkout. We call
                    before we come.
                  </span>
                </p>
              )}
              <FeaturesBox features={features} />
            </div>
          </div>
        )}
        {resources}
        <ProductFacts
          product={product}
          variant={variant}
          brand={brand}
          content={content}
          colour={colour}
        />
        {related}
        <section className={`frame ${styles.message}`}>
          <DetailsForm id="product" productHandle={product.handle} />
        </section>
      </article>
      <TrustStrip points={trustPoints} label="Why buy from Talasey" />
    </>
  );
}
