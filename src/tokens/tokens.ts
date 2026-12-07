// From the Extended Range Brand Styling 2026 guide: deep plum, white and soft neutrals.
export const color = {
  brand50: '#F3EEF1',
  brand600: '#6A1F62',
  brand800: '#52104B',
  brand950: '#3F033A',
  sand: '#DDD3CB',
  stone: '#F3F0EC',
  stoneMuted: '#C4B2BF',
  silver: '#DADADA',
  ink: '#3C3C3B',
  // A touch darker than the guide's #5A5A58 so secondary text keeps the PRD's 7:1 on every light surface.
  inkMuted: '#50504E',
  stone50: '#F8F6F3',
  line: '#E4DED8',
  white: '#FFFFFF',
  success: '#1F6B45',
  warning: '#8A4B00',
  error: '#B3261E',
  border: '#8A7D86',
  placeholder: '#716670',
  successSoft: '#EAF3EE',
  warningSoft: '#FBF1E4',
  errorSoft: '#FBEDEC',
  scrim: 'rgb(31 2 29 / 0.48)',
} as const;

// Headings in Gilda Display, the free stand-in for The Seasons (Adobe Fonts) in the brand guide;
// text in Hanken Grotesk: Extra Light for body copy, Regular for sub-headings.
export const font = {
  display: "'Gilda Display', Georgia, serif",
  body: "'Hanken Grotesk', system-ui, sans-serif",
} as const;

export const fontWeight = {
  extraLight: '200',
  light: '300',
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

// PRD section 18 type scale in pixels: phones get the mobile size, 1280px screens and wider the
// desktop size, and sizes in between scale smoothly.
export const typeScale = {
  h1: { mobile: 36, desktop: 56 },
  h2: { mobile: 28, desktop: 40 },
  h3: { mobile: 22, desktop: 26 },
  h4: { mobile: 18, desktop: 20 },
  lead: { mobile: 18, desktop: 20 },
  body: { mobile: 16, desktop: 17 },
  label: { mobile: 15, desktop: 15 },
  small: { mobile: 14, desktop: 14 },
  caption: { mobile: 13, desktop: 13 },
  micro: { mobile: 12, desktop: 12 },
} as const;

export const viewport = { mobile: 375, desktop: 1280 } as const;

const rem = (px: number) => `${+(px / 16).toFixed(4)}rem`;

export function fluid({ mobile, desktop }: { mobile: number; desktop: number }): string {
  if (mobile === desktop) return rem(mobile);
  const slope = (desktop - mobile) / (viewport.desktop - viewport.mobile);
  const intercept = mobile - slope * viewport.mobile;
  return `clamp(${rem(mobile)}, ${rem(intercept)} + ${+(slope * 100).toFixed(4)}vw, ${rem(desktop)})`;
}

export const fontSize = {
  h1: fluid(typeScale.h1),
  h2: fluid(typeScale.h2),
  h3: fluid(typeScale.h3),
  h4: fluid(typeScale.h4),
  lead: fluid(typeScale.lead),
  body: fluid(typeScale.body),
  label: fluid(typeScale.label),
  small: fluid(typeScale.small),
  caption: fluid(typeScale.caption),
  micro: fluid(typeScale.micro),
} as const;

export const lineHeight = {
  tight: '1.1',
  heading: '1.2',
  snug: '1.35',
  body: '1.6',
} as const;

export const letterSpacing = {
  tight: '-0.01em',
  eyebrow: '0.12em',
} as const;

export const space = {
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  6: '1.5rem',
  8: '2rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
  section: fluid({ mobile: 48, desktop: 96 }),
} as const;

// Small radii, like the squares in the logo. Photos have none.
export const radius = {
  tag: '2px',
  control: '4px',
  card: '6px',
  field: '8px',
  panel: '12px',
  pill: '999px',
} as const;

export const border = {
  input: '1.5px',
} as const;

export const focus = {
  ringWidth: '3px',
  ringColor: color.brand600,
  ringColorOnDark: color.white,
  ringOffset: '2px',
} as const;

// WCAG 2.2 target size: 44px for touch, 24px between small inline controls.
export const target = {
  min: '44px',
  spacing: '24px',
} as const;

export const control = {
  height: '48px',
  heightCompact: '44px',
} as const;

// Cards lift on hover; the sticky basket bar sits above the page.
export const shadow = {
  card: '0 1px 2px rgb(42 40 44 / 0.06), 0 8px 24px rgb(42 40 44 / 0.08)',
  stickyBar: '0 -4px 16px rgb(42 40 44 / 0.12)',
  sm: '0 1px 2px rgb(42 40 44 / 0.08)',
  md: '0 2px 4px rgb(42 40 44 / 0.06), 0 12px 32px rgb(42 40 44 / 0.12)',
  lg: '0 4px 8px rgb(42 40 44 / 0.08), 0 24px 64px rgb(42 40 44 / 0.18)',
} as const;

// Short and calm; turned off when the visitor asks for reduced motion.
export const motion = {
  fast: '120ms',
  medium: '240ms',
  slow: '480ms',
  ease: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
  easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  easeIn: 'cubic-bezier(0.7, 0, 0.84, 0)',
} as const;

export const layout = {
  maxWidth: '1280px',
  gutterDesktop: '80px',
  gutterMobile: '16px',
  columnsDesktop: '12',
  columnsMobile: '4',
  columnGap: '24px',
  measure: '70ch',
  narrow: '40rem',
  content: '52rem',
  wide: '96rem',
} as const;

export const layer = {
  header: '50',
  drawer: '80',
  modal: '90',
  toast: '100',
} as const;

export const tokens = {
  color,
  font,
  fontWeight,
  fontSize,
  lineHeight,
  letterSpacing,
  space,
  radius,
  border,
  focus,
  target,
  control,
  shadow,
  motion,
  layout,
  layer,
} as const;

export type Tokens = typeof tokens;
