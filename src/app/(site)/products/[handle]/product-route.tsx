import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { RelatedProducts } from '@/features/catalogue';
import { AddToBasket, CoverageCalculator, MadeToMeasure } from '@/features/checkout';
import { getInspirationFor, InGardens } from '@/features/content';
import { SiteSurvey } from '@/features/contact';
import { toSearchRecord } from '@/features/search';
import { getSiteSettings } from '@/features/layout';
import {
  getChosenExtras,
  getProduct,
  getProductView,
  leadTimeText,
  MERGED_PRODUCTS,
  OfflineAction,
  ProductPage,
  ProductActions,
  ProductPhotos,
  productDescription,
  StockAlertForm,
  productPath,
  productStructuredData,
  withDownloads,
} from '@/features/product';
import type { Product } from '@/api-client';
import { areaFrom } from '@/lib/coverage';
import { optional } from '@/lib/problems/optional.server';
import { Section } from '@/lib/problems/Section';
import { formatPrice } from '@/lib/format';
import { readFeedback } from '@/lib/form-feedback.server';
import { JsonLd } from '@/lib/JsonLd';
import {
  getPergolaForProduct,
  getPergolaPagesUsing,
  PergolaAddOnLinks,
  PergolaProduct,
  startFromQuery,
  startFromSku,
} from '@/features/pergola';
import { FenceProduct, getFenceForProduct } from '@/features/fencing';
import { getProductResources, ProductVideos } from '@/features/knowledge-hub';
import { pageMetadata } from '@/lib/seo';
import { offerFor } from '@/features/samples';
import {
  COLOUR_OPTION,
  colourFromSlug,
  colourPath,
  colourTitle,
  pageColours,
} from '@/lib/product-colours';
import { slugify } from '@/lib/slug';

const ENQUIRY_ONLY = '3';
const BUILT_TO_ORDER = '4';

type Query = Record<string, string | string[] | undefined>;

// The product and the options chosen on its page, for a stockist enquiry. The colour is already in
// a colour page's title.
const specOf = (title: string, options: Record<string, string>, size: string | null) =>
  [
    title,
    ...Object.entries(options)
      .filter(([name]) => name !== COLOUR_OPTION)
      .map(([name, value]) => `${name}: ${value}`),
    ...(size && !options.Size ? [`Size: ${size}`] : []),
  ].join(', ');

// A product sold in one size names it in its words, such as "600x600mm slabs".
const SIZE_IN_WORDS = /\b\d{2,4}\s?[x×]\s?\d{2,4}(?:\s?[x×]\s?\d{1,4})?\s?mm\b/i;
const sizeInWords = (...texts: (string | null | undefined)[]) =>
  texts.map((text) => text?.match(SIZE_IN_WORDS)?.[0]).find(Boolean) ?? null;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// An old per-colour listing with no product of its own opens the combined listing on its colour.
async function redirectIfMerged(handle: string) {
  const merged = MERGED_PRODUCTS[handle];
  if (merged && (await getProduct(merged.handle))) {
    permanentRedirect(colourPath(merged.handle, merged.colour));
  }
}

// A colour page's address names the colour; on the product's own page ?colour= picks one.
export async function productRouteMetadata(
  handle: string,
  query: Query,
  colourSlug?: string,
): Promise<Metadata> {
  const product = await getProduct(handle);
  if (!product) await redirectIfMerged(handle);
  if (!product) notFound();
  const colour = colourSlug ? colourFromSlug(product.options, colourSlug) : null;
  if (colourSlug && !colour) notFound();
  return pageMetadata({
    title: `${colour ? colourTitle(product.title, colour) : product.title} | Talasey`,
    description: productDescription(product),
    path: colour ? colourPath(product.handle, colour) : productPath(product.handle),
    noindex: Object.keys(query).length > 0,
    image: product.thumbnail,
  });
}

// "You may also need": only the products staff chose for this one, nothing added by itself.
async function relatedTo(product: Product) {
  const chosen = await getChosenExtras(product.handle);
  return { products: chosen.map(toSearchRecord) };
}

export async function ProductRoute({
  handle,
  query,
  colourSlug,
  shown,
}: {
  handle: string;
  query: Query;
  colourSlug?: string;
  // The product as staff see it in the editor's preview, published or not.
  shown?: Product;
}) {
  const found = shown ?? (await getProduct(handle));
  if (!found) await redirectIfMerged(handle);
  if (!found) notFound();
  const colour = colourSlug ? colourFromSlug(found.options, colourSlug) : null;
  if (colourSlug && !colour) notFound();
  const [view, feedback, settings] = await Promise.all([
    getProductView(handle, colour ? { ...query, colour: slugify(colour) } : query, shown),
    readFeedback(),
    getSiteSettings(),
  ]);
  if (!view) notFound();
  const { variant, colours, extras, pricing, stock } = view;
  const skus = view.product.variants.flatMap((option) => option.sku ?? []);
  const [related, resources, pergola, fence, gardens] = await Promise.all([
    optional('Related products', relatedTo(view.product), { products: [] }),
    optional('Guides and videos', getProductResources(view.product.handle), {
      documents: [],
      videos: [],
    }),
    getPergolaForProduct(skus),
    query.buy === 'boards' ? null : getFenceForProduct(view.product.handle),
    optional('Garden photos', getInspirationFor(view.product.handle), []),
  ]);
  const colourNames = pergola || fence ? [] : pageColours(view.product.options);

  // A product in several colours has a page per colour. Its own address shows the range, with
  // the range's words and its first colour picked; ?colour= goes to that colour's page.
  if (colourNames.length > 0 && !colour) {
    const asked = colourFromSlug(view.product.options, first(query.colour) ?? '');
    if (asked) {
      const { colour: _colour, ...rest } = query;
      const others = new URLSearchParams(
        Object.entries(rest).flatMap(([key, value]) => (value ? [[key, String(value)]] : [])),
      ).toString();
      permanentRedirect(`${colourPath(handle, asked)}${others ? `?${others}` : ''}`);
    }
  }
  const opening = colourNames.length > 0 && !colour;
  const shownColour = colour ?? (opening ? (variant?.options.Colour ?? colourNames[0]) : null);

  const product = colour
    ? { ...view.product, title: colourTitle(view.product.title, colour) }
    : view.product;
  const path = colour ? colourPath(handle, colour) : view.path;
  const breadcrumbs = colour
    ? [...view.breadcrumbs.slice(0, -1), { name: product.title, path }]
    : view.breadcrumbs;
  const colourSample = colour ? offerFor(view.samples, handle, colour) : null;
  const samples = colour ? (colourSample ? [colourSample] : []) : view.samples;
  const colourPaths = Object.fromEntries(
    colourNames.map((name) => [name, colourPath(handle, name)]),
  );
  const actions = (
    <ProductActions
      title={product.title}
      handle={product.handle}
      path={path}
      hasSamples={false}
      spec={product.title}
    />
  );
  const oneSize = sizeInWords(view.content.description, product.description, product.subtitle);
  const spec = specOf(product.title, variant?.options ?? {}, oneSize);
  const outOfStock = Boolean(variant?.priceIncVat) && stock.level === 'out-of-stock';
  const content = withDownloads(
    view.content,
    resources.documents.map((document) => ({ title: document.title, url: document.file })),
  );

  return (
    <>
      <ProductPage
        {...view}
        content={content}
        heading={view.product.title}
        product={product}
        path={path}
        breadcrumbs={breadcrumbs}
        colour={shownColour}
        opening={opening}
        colourPaths={colourPaths}
        spec={spec}
        samples={samples}
        enquiryOnly={product.pageType === ENQUIRY_ONLY}
        top={
          fence ? (
            <FenceProduct
              {...fence}
              title={product.title}
              subtitle={product.subtitle}
              photos={<ProductPhotos photos={view.photos} name={product.title} />}
              actions={actions}
              singlePath={`${view.path}?buy=boards`}
            />
          ) : (
            pergola && (
              <PergolaProduct
                {...pergola}
                title={product.title}
                subtitle={product.subtitle}
                actions={actions}
                start={
                  startFromQuery(pergola.builder, query) ??
                  (Object.keys(query).some((key) => key !== 'design')
                    ? startFromSku(pergola.builder, variant?.sku)
                    : undefined)
                }
              />
            )
          )
        }
        resources={
          <Section area="shop" label="Videos" hideWhenFailed>
            <ProductVideos videos={resources.videos} />
          </Section>
        }
        related={
          <Section area="shop" label="Related products" hideWhenFailed>
            <InGardens items={gardens} />
            <RelatedProducts heading="You may also need" products={related.products} />
          </Section>
        }
      >
        {product.pageType === ENQUIRY_ONLY ? (
          <SiteSurvey
            productHandle={product.handle}
            productTitle={product.title}
            sizes={product.options.find((option) => option.title === 'Size')?.values ?? []}
          />
        ) : product.pageType === BUILT_TO_ORDER ? (
          <PergolaAddOnLinks pages={await getPergolaPagesUsing(skus)} />
        ) : !product.sellOnline ? (
          <OfflineAction
            phone={settings.contactPhone}
            handle={product.handle}
            spec={spec}
            size={variant?.options.Size ? null : oneSize}
            colours={colours && { label: colours.label, options: colours.options }}
            unit={view.profile.unit}
            calculator={
              variant?.coverageM2 ? (
                <CoverageCalculator
                  profile={view.profile}
                  coverageM2={variant.coverageM2}
                  packPricePence={null}
                  extras={[]}
                  defaultQuantity="1"
                  defaultArea={areaFrom(query.area)?.toString() ?? ''}
                />
              ) : undefined
            }
          />
        ) : product.madeToMeasure && product.measurements && product.variants[0] ? (
          <MadeToMeasure
            handle={product.handle}
            variantId={product.variants[0].id}
            measurements={product.measurements}
            colours={colours}
            coloursWhen={product.colourChoice}
            leadTime={`Made to order${
              leadTimeText(product.leadTime)
                ? `, dispatched in ${leadTimeText(product.leadTime)}`
                : ''
            }`}
          />
        ) : product.madeToMeasure ? (
          <p>Made to your measurements. Call us for a quote while online ordering is set up.</p>
        ) : (
          <AddToBasket
            key={variant?.id}
            variantId={variant?.priceIncVat ? variant.id : null}
            colours={colours}
            extras={extras}
            coverageM2={pricing?.coverageM2}
            packPricePence={pricing ? Math.round(pricing.perPack.amount * 100) : null}
            profile={view.profile}
            initialState={feedback.basket}
            startArea={areaFrom(query.area)}
            bar={
              pricing
                ? {
                    title: product.title,
                    price: `${formatPrice(pricing.perPack)}${pricing.coverageM2 ? ` per ${view.profile.unit.one}` : ''}`,
                  }
                : undefined
            }
          />
        )}
        {outOfStock && variant && (
          <StockAlertForm key={variant.id} variantId={variant.id} feedback={feedback.alert} />
        )}
      </ProductPage>
      {productStructuredData(
        product,
        product.pageType === ENQUIRY_ONLY ? null : variant,
        view.content.faqs,
        path,
      ).map((data) => (
        <JsonLd key={String(data['@type'])} data={data} />
      ))}
    </>
  );
}
