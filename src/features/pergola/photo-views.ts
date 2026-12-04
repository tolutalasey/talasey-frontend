import {
  PANELS,
  type Fixing,
  type PergolaRules,
  type PergolaSize,
  type SideId,
  type Slat,
} from './rules';

// Studio photos for the photo builder, in /public/images/pergola-builder. One whole-pergola photo
// per range, size and fixing, and one straight-on photo per side length and side choice.
const FOLDER = '/images/pergola-builder';

export const PHOTO_WIDTH = 1600;
export const PHOTO_HEIGHT = 1195;

const WHOLE = new Set([
  'origin-3x3-free-standing',
  'origin-4x3-free-standing',
  'origin-3x3-wall-mounted',
  'origin-4x3-wall-mounted',
  'prestige-3x3-free-standing',
  'prestige-4x3-free-standing',
  'prestige-6x4-free-standing',
  'prestige-3x3-wall-mounted',
  'prestige-4x3-wall-mounted',
  'prestige-6x4-wall-mounted',
]);

const SIDE_LENGTHS = [3, 4, 6];

export type SideLook = 'open' | 'screen' | 'horizontal' | 'vertical';

const model = (rules: Pick<PergolaRules, 'slug'>) =>
  rules.slug.startsWith('prestige') ? 'prestige' : 'origin';

// The whole pergola at this size and fixing, or the nearest photo there is.
export function wholePhoto(
  rules: Pick<PergolaRules, 'slug'>,
  size: Pick<PergolaSize, 'width' | 'depth'> | null,
  fixing: Fixing | null,
): string {
  const range = model(rules);
  const shape = size ? `${size.width}x${size.depth}` : '3x3';
  const wanted = [
    `${range}-${shape}-${fixing ?? 'free-standing'}`,
    `${range}-${shape}-free-standing`,
    `${range}-3x3-free-standing`,
  ].find((name) => WHOLE.has(name));
  return `${FOLDER}/${wanted ?? 'origin-3x3-free-standing'}.webp`;
}

// How a side looks with this choice: open, a wind screen, or panels with mostly this kind of slat.
export function sideLook(option: { name: string; kind: string } | null, slats: Slat[]): SideLook {
  if (!option) return 'open';
  if (option.kind === PANELS) {
    const upright = slats.filter((slat) => slat === 'vertical').length;
    return upright * 2 > slats.length ? 'vertical' : 'horizontal';
  }
  return /screen/i.test(option.name) ? 'screen' : 'open';
}

export function sidePhoto(length: number, look: SideLook): string {
  const nearest = SIDE_LENGTHS.reduce((best, candidate) =>
    Math.abs(candidate - length) < Math.abs(best - length) ? candidate : best,
  );
  return `${FOLDER}/side-${nearest}-${look}.webp`;
}

type Point = readonly [number, number];

// Photos where each side can be dressed on its own: the open pergola plus one see-through layer
// per side and look, drawn from the same camera, and where each side sits in the picture.
const LAYERED: Record<string, Record<SideId, Point[]>> = {
  'prestige-3x3-free-standing': {
    front: [
      [300, 272],
      [978, 163],
      [980, 1015],
      [295, 928],
    ],
    right: [
      [935, 165],
      [1312, 316],
      [1312, 902],
      [935, 1015],
    ],
    back: [
      [738, 398],
      [1300, 355],
      [1310, 902],
      [735, 860],
    ],
    left: [
      [300, 330],
      [770, 402],
      [770, 860],
      [295, 928],
    ],
  },
};

// Far sides first, so the near sides cover them.
const DRAW_ORDER: SideId[] = ['back', 'left', 'right', 'front'];

export interface LayeredScene {
  base: string;
  layers: { side: SideId; src: string }[];
  outline: string | null;
}

// The pergola with every dressed side drawn in, and the outline of the side being chosen.
export function layeredScene(
  rules: Pick<PergolaRules, 'slug'>,
  size: Pick<PergolaSize, 'width' | 'depth'> | null,
  fixing: Fixing | null,
  looks: Partial<Record<SideId, SideLook>>,
  active: SideId | null,
): LayeredScene | null {
  if (!size) return null;
  const key = `${model(rules)}-${size.width}x${size.depth}-${fixing ?? 'free-standing'}`;
  const faces = LAYERED[key];
  if (!faces) return null;
  return {
    base: `${FOLDER}/${key}.webp`,
    layers: DRAW_ORDER.flatMap((side) => {
      const look = looks[side];
      return look && look !== 'open'
        ? [{ side, src: `${FOLDER}/layers/${key}/${side}-${look}.webp` }]
        : [];
    }),
    outline: active ? faces[active].map((point) => point.join(',')).join(' ') : null,
  };
}

export interface PergolaPhoto {
  file: string;
  kind: 'setting' | 'studio' | 'dimensions';
  width: number;
  height: number;
  with: string[];
}

export interface GalleryPhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const KIND_TEXT: Record<PergolaPhoto['kind'], string> = {
  setting: 'in a garden',
  studio: 'on its own',
  dimensions: 'with its measurements',
};

const listed = (items: string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

// Talasey's own photos of the pergola at this size and fixing: in gardens, on its own, then
// its measurements.
export function galleryPhotos(
  rules: Pick<PergolaRules, 'slug' | 'range'>,
  size: Pick<PergolaSize, 'width' | 'depth' | 'label'> | null,
  fixing: Fixing | null,
  photos: Record<string, PergolaPhoto[]>,
): GalleryPhoto[] {
  if (!size) return [];
  const key = `${model(rules)}-${size.width}x${size.depth}-${fixing ?? 'free-standing'}`;
  return (photos[key] ?? []).map((photo) => ({
    src: `/images/pergolas/${key}/${photo.file}`,
    alt: [
      `${rules.range} Pergola ${size.label}, ${fixing === 'wall-mounted' ? 'wall-mounted' : 'free-standing'}, ${KIND_TEXT[photo.kind]}`,
      photo.with.length ? `with ${listed(photo.with)}` : '',
    ]
      .filter(Boolean)
      .join(' '),
    width: photo.width,
    height: photo.height,
  }));
}
