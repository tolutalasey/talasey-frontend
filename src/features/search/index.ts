export { SearchLauncher } from './components/SearchLauncher';
export { colourFamily } from './colour-families';
export { FACETS, PRICE_BANDS } from './facets';
export {
  hasFilters,
  listingHref,
  parseListingParams,
  sameFilters,
  withoutFilter,
  type ListingParams,
} from './filters';
export { getSearchRecords, searchProducts } from './loaders.server';
export {
  SORTS,
  type FacetCount,
  type FilterValues,
  type SearchRequest,
  type SearchResult,
  type SearchScope,
  type Sort,
  type Suggestion,
} from './product-search';
export { toSearchRecord, type SearchRecord } from './record';
export { allowedTypos, alternativesFor, editDistance, words } from './text';
export {
  completions,
  NO_SUGGESTIONS,
  typedStart,
  type HeaderLink,
  type HeaderProduct,
  type HeaderSuggestions,
} from './header-suggestions';
