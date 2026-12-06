'use client';

import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { announceFormChange } from '@/features/staff/client';
import gallery from './ProductPhotos.module.css';

interface Props {
  // One card per saved photo, in their saved order.
  cards: { key: string; card: ReactNode }[];
  // Shown after the photos, such as the box to add more.
  after?: ReactNode;
}

const moved = (order: number[], from: number, to: number) => {
  const next = order.filter((index) => index !== from);
  next.splice(next.indexOf(to) + (order.indexOf(from) < order.indexOf(to) ? 1 : 0), 0, from);
  return next;
};

// Photos dragged into the order they show in; the first is the main photo. Each card also has
// buttons to move it, for keyboards and touch screens. The order is sent with the form.
export function PhotoOrder({ cards, after }: Props) {
  const grid = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState(() => cards.map((_, index) => index));
  const [dragging, setDragging] = useState<number | null>(null);
  const changed = useRef(false);

  useEffect(() => {
    if (changed.current) announceFormChange(grid.current);
    changed.current = true;
  }, [order]);

  const step = (index: number, by: number) => {
    setOrder((now) => {
      const at = now.indexOf(index);
      const to = at + by;
      if (to < 0 || to >= now.length) return now;
      const next = [...now];
      [next[at], next[to]] = [next[to] as number, next[at] as number];
      return next;
    });
  };

  const drop = (target: number) => (event: DragEvent) => {
    event.preventDefault();
    if (dragging !== null && dragging !== target) {
      setOrder((now) => moved(now, dragging, target));
    }
    setDragging(null);
  };

  return (
    <div ref={grid} className={gallery.grid}>
      {order.map((index, place) => {
        const item = cards[index];
        if (!item) return null;
        return (
          <div
            key={item.key}
            className={`${gallery.orderable} ${place === 0 ? gallery.lead : ''}`}
            data-dragging={dragging === index || undefined}
            // Dragging starts on the photo, not in its fields, so text in them can still be
            // selected with the mouse.
            onPointerDown={(event) => {
              event.currentTarget.draggable = !(event.target as Element).closest(
                'input, select, textarea, button, label',
              );
            }}
            onDragStart={(event) => {
              setDragging(index);
              event.dataTransfer.effectAllowed = 'move';
            }}
            onDragEnd={() => setDragging(null)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={drop(index)}
          >
            <input type="hidden" name={`image.${index}.position`} value={place} />
            {place === 0 && <span className={gallery.leadTag}>Main photo</span>}
            {item.card}
            <div className={gallery.moves}>
              <button
                type="button"
                onClick={() => step(index, -1)}
                disabled={place === 0}
                aria-label="Move this photo earlier"
              >
                ←
              </button>
              <span>Drag to reorder</span>
              <button
                type="button"
                onClick={() => step(index, 1)}
                disabled={place === order.length - 1}
                aria-label="Move this photo later"
              >
                →
              </button>
            </div>
          </div>
        );
      })}
      {after}
    </div>
  );
}
