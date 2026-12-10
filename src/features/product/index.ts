export { ProductPage } from './components/ProductPage';
export { StockAlertForm } from './components/StockAlertForm';
export { OfflineAction } from './components/OfflineAction';
export { ProductActions } from './components/ProductActions';
export { ProductPhotos } from './components/ProductPhotos';
export {
  builtInProductWords,
  getChosenExtras,
  getProduct,
  getProductHandles,
} from './loaders.server';
export { productDescription, productPath, productStructuredData } from './seo';
export { getProductView, leadTimeText, type ProductView } from './view.server';
export { withDownloads } from './downloads';
export { withBuiltInWords } from './content';
export { thicknessText } from './thickness';
export { MERGED_PRODUCTS } from '@/lib/merged-products';
