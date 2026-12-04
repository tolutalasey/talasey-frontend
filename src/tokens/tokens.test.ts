import { describe, expect, it } from 'vitest';
import { color, fluid, fontSize, typeScale, viewport } from './tokens';

const sizeAt = (clamp: string, width: number) => {
  const match = /clamp\(([\d.]+)rem, ([-\d.]+)rem \+ ([\d.]+)vw, ([\d.]+)rem\)/.exec(clamp);
  if (!match) return Number.parseFloat(clamp) * 16;
  const [min, base, slope, max] = match.slice(1).map(Number) as [number, number, number, number];
  return Math.min(Math.max(base * 16 + (slope * width) / 100, min * 16), max * 16);
};

describe('type scale', () => {
  it.each(Object.entries(typeScale))(
    '%s is the PRD mobile size on phones and the desktop size at 1280px',
    (name, size) => {
      const clamp = fontSize[name as keyof typeof fontSize];
      expect(sizeAt(clamp, viewport.mobile)).toBeCloseTo(size.mobile, 1);
      expect(sizeAt(clamp, viewport.desktop)).toBeCloseTo(size.desktop, 1);
    },
  );

  it('uses a fixed size when phone and desktop sizes match', () => {
    expect(fluid({ mobile: 14, desktop: 14 })).toBe('0.875rem');
  });
});

describe('colour tokens', () => {
  it('match the Extended Range brand styling guide', () => {
    expect(color).toMatchObject({
      brand600: '#6A1F62',
      brand800: '#52104B',
      brand950: '#3F033A',
      brand50: '#F3EEF1',
      stone: '#F3F0EC',
      ink: '#3C3C3B',
      inkMuted: '#50504E',
      stone50: '#F8F6F3',
      line: '#E4DED8',
      success: '#1F6B45',
    });
  });
});
