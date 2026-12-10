interface Thickness {
  thicknessMm: number | null;
  thicknessMaxMm: number | null;
}

// "20" or, when it varies, "8–12". Empty when no thickness is set.
export const thicknessText = (variant: Thickness | null | undefined, dash = '–') => {
  if (!variant?.thicknessMm) return '';
  return variant.thicknessMaxMm
    ? `${variant.thicknessMm}${dash}${variant.thicknessMaxMm}`
    : `${variant.thicknessMm}`;
};
