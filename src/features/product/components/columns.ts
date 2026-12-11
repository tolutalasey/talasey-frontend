import type { CSSProperties } from 'react';

// Four or more buttons line up in columns, each as wide as the longest label plus what sits
// beside it; fewer sit side by side at their own width, since they wrap to one button at most.
export function columnsFor(labels: string[], besideText: string) {
  if (labels.length < 4) return {};
  const longest = Math.max(...labels.map((label) => label.length));
  const style = {
    '--choice-width': `calc(${longest} * 0.52em + ${besideText})`,
  } as CSSProperties;
  return { style, 'data-columns': true };
}
