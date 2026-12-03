import type { ReactNode } from 'react';
import {
  CompassIcon,
  DocumentIcon,
  HomeIcon,
  ImageIcon,
  LayersIcon,
  LinkIcon,
  MailIcon,
  PoundIcon,
  ProductsIcon,
  QuestionIcon,
  ScaleIcon,
  SettingsIcon,
  SwatchIcon,
} from '@/features/staff';

interface TypeMeta {
  icon: ReactNode;
  text: string;
}

const META: Record<string, TypeMeta> = {
  home: { icon: <HomeIcon />, text: 'The main heading, introduction and buttons.' },
  page: {
    icon: <DocumentIcon />,
    text: 'Text pages such as About, the landscaper scheme, know before you buy and the policies.',
  },
  'brand-page': { icon: <SwatchIcon />, text: 'A page for each brand.' },
  'project-page': { icon: <LayersIcon />, text: 'Pages about garden projects.' },
  'range-page': {
    icon: <DocumentIcon />,
    text: 'The text on range and category pages.',
  },
  'product-extras': {
    icon: <ProductsIcon />,
    text: 'Extra content shown on product pages.',
  },
  'pergola-builder': {
    icon: <LayersIcon />,
    text: 'Sizes, SKUs and side options for each pergola builder.',
  },
  'fence-builder': {
    icon: <LayersIcon />,
    text: 'Styles, heights, posts and extras for each fence kit builder.',
  },
  'product-finder': {
    icon: <CompassIcon />,
    text: 'The answers in the product finder and what each one favours.',
  },
  guide: { icon: <CompassIcon />, text: 'Guides and buying advice.' },
  'news-post': {
    icon: <DocumentIcon />,
    text: 'News and blog articles, with their categories.',
  },
  faq: {
    icon: <QuestionIcon />,
    text: 'Questions and answers for shoppers.',
  },
  'hub-document': {
    icon: <DocumentIcon />,
    text: 'PDFs in the Knowledge Hub: guides, data sheets and declarations.',
  },
  video: {
    icon: <ImageIcon />,
    text: 'YouTube videos in the Knowledge Hub and on product pages.',
  },
  brochure: {
    icon: <DocumentIcon />,
    text: 'The brochures on the brochures page, with their Flipsnack links.',
  },
  acknowledgement: {
    icon: <ImageIcon />,
    text: 'Installers thanked for the photos in our brochures.',
  },
  inspiration: {
    icon: <ImageIcon />,
    text: 'Inspiration photos and their captions.',
  },
  navigation: { icon: <LayersIcon />, text: 'The links in the site menus.' },
  'site-settings': {
    icon: <SettingsIcon />,
    text: 'Phone, email, opening hours and social profiles.',
  },
  redirect: { icon: <LinkIcon />, text: 'Old addresses and where they now go.' },
  email: { icon: <MailIcon />, text: 'The wording of emails customers get.' },
  legal: {
    icon: <ScaleIcon />,
    text: 'Approved wording. Only the owner publishes it.',
  },
  finance: {
    icon: <PoundIcon />,
    text: 'Approved wording. Only the owner publishes it.',
  },
};

const FALLBACK: TypeMeta = { icon: <DocumentIcon />, text: '' };

export const typeMeta = (type: string): TypeMeta => META[type] ?? FALLBACK;
