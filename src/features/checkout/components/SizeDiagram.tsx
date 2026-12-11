import type { Measurements } from '@/api-client';
import styles from './SizeDiagram.module.css';

type Dimension = Measurements['dimensions'][number];

interface Props {
  dimensions: Dimension[];
  sizes: Record<string, number>;
  unit: string;
  // The size being typed, drawn in the brand colour.
  active: string | null;
}

interface Line {
  key: string;
  from: [number, number];
  to: [number, number];
  // Which side of the line its words sit.
  side: 'above' | 'below' | 'left' | 'right';
}

interface Shape {
  outline: string;
  lines: Line[];
  // Where the drawing starts from the top, so no shape leaves empty space above it.
  top: number;
}

// Seen from above, in a 240 by 195 box. The shape is drawn to a fixed size, not to scale, so it
// stays readable whatever is typed.
const SHAPES: Record<string, Shape> = {
  DHLW: {
    outline: 'M60 26 H105 V117 H215 V162 H60 Z',
    lines: [
      { key: 'W', from: [60, 174], to: [215, 174], side: 'below' },
      { key: 'L', from: [48, 26], to: [48, 162], side: 'left' },
      { key: 'D', from: [60, 14], to: [105, 14], side: 'above' },
    ],
    top: 0,
  },
  DHW: {
    outline: 'M50 50 H210 V150 H50 Z',
    lines: [
      { key: 'W', from: [50, 166], to: [210, 166], side: 'below' },
      { key: 'D', from: [224, 50], to: [224, 150], side: 'right' },
    ],
    top: 36,
  },
  HW: {
    outline: 'M130 30 A70 70 0 1 1 129.99 30 Z',
    lines: [{ key: 'W', from: [60, 100], to: [200, 100], side: 'above' }],
    top: 22,
  },
};

const shapeFor = (dimensions: Dimension[]) =>
  SHAPES[
    dimensions
      .map((dimension) => dimension.key)
      .sort()
      .join('')
  ] ?? null;

function wordsAt({ from, to, side }: Line): { x: number; y: number; rotate: number } {
  const x = (from[0] + to[0]) / 2;
  const y = (from[1] + to[1]) / 2;
  if (side === 'left') return { x: x - 8, y, rotate: -90 };
  if (side === 'right') return { x: x + 8, y, rotate: 90 };
  return { x, y: side === 'above' ? y - 7 : y + 15, rotate: 0 };
}

function Measure({ line, label, active }: { line: Line; label: string; active: boolean }) {
  const [x1, y1] = line.from;
  const [x2, y2] = line.to;
  const [dx, dy] = y1 === y2 ? [0, 5] : [5, 0];
  const words = wordsAt(line);
  return (
    <g className={active ? styles.active : styles.measure}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <line x1={x1 - dx} y1={y1 - dy} x2={x1 + dx} y2={y1 + dy} />
      <line x1={x2 - dx} y1={y2 - dy} x2={x2 + dx} y2={y2 + dy} />
      <text
        x={words.x}
        y={words.y}
        textAnchor="middle"
        dominantBaseline={words.rotate ? 'middle' : 'auto'}
        transform={words.rotate ? `rotate(${words.rotate} ${words.x} ${words.y})` : undefined}
      >
        {label}
      </text>
    </g>
  );
}

// Which size is which: the planter from above and from the side, each measurement named as its
// box is, with the number typed so far.
export function SizeDiagram({ dimensions, sizes, unit, active }: Props) {
  const shape = shapeFor(dimensions);
  if (!shape) return null;
  const labelOf = (key: string) => {
    const dimension = dimensions.find((each) => each.key === key);
    if (!dimension) return '';
    return sizes[key] ? `${dimension.label}: ${sizes[key]} ${unit}` : dimension.label;
  };
  const height = dimensions.find((dimension) => dimension.key === 'H');

  return (
    <figure className={styles.diagram}>
      <div className={styles.views}>
        <svg
          viewBox={`0 ${shape.top} 250 ${216 - shape.top}`}
          role="img"
          aria-label="Which measurement is which, from above"
        >
          <path d={shape.outline} className={styles.shape} />
          {shape.lines.map((line) => (
            <Measure
              key={line.key}
              line={line}
              label={labelOf(line.key)}
              active={active === line.key}
            />
          ))}
          <text x="130" y="212" textAnchor="middle" className={styles.caption}>
            From above
          </text>
        </svg>
        {height && (
          <svg
            viewBox="250 56 160 160"
            role="img"
            aria-label="Which measurement is which, from the side"
            className={styles.side}
          >
            <path d="M270 70 H370 V170 H270 Z" className={styles.shape} />
            <path d="M262 70 H378" className={styles.flange} />
            <Measure
              line={{ key: 'H', from: [386, 70], to: [386, 170], side: 'right' }}
              label={labelOf('H')}
              active={active === 'H'}
            />
            <text x="320" y="212" textAnchor="middle" className={styles.caption}>
              From the side
            </text>
          </svg>
        )}
      </div>
      <figcaption className={styles.note}>
        Outside measurements. The drawing shows which is which, not the shape to scale.
      </figcaption>
    </figure>
  );
}
