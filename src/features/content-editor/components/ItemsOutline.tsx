'use client';

import { useEffect, useState, type DragEvent, type FormEvent } from 'react';
import type { Data, Field, ProductChoice } from '../fields';
import { ContentFields } from './ContentFields';
import { usePick } from './PickContext';
import styles from './ItemsOutline.module.css';

type ListField = Extract<Field, { fields: Field[] }>;

interface Props {
  field: ListField;
  value: unknown;
  path: string;
  products?: ProductChoice[];
}

// Where each list's rows stand: how many there are, the order they show in, and which are removed.
interface Layout {
  count: Record<string, number>;
  order: Record<string, number[]>;
  removed: Record<string, boolean>;
}

const rowsOf = (value: unknown): Data[] => (Array.isArray(value) ? (value as Data[]) : []);
const textOf = (value: unknown) => (typeof value === 'string' ? value : '');
const isList = (field: Field): field is ListField => field.kind === 'items';
const ownFieldsOf = (field: ListField) => field.fields.filter((child) => !isList(child));
const listsOf = (field: ListField) => field.fields.filter(isList);
const titleName = (field: ListField) => field.fields.find((child) => child.kind === 'text')?.name;

// "Sections" → "section", "Links under this section" → "link"; the top list's rows are items.
const nounOf = (field: ListField, top: boolean) =>
  top ? 'item' : (field.label.split(' ')[0] ?? 'item').toLowerCase().replace(/s$/, '');

function layoutOf(field: ListField, rows: Data[], path: string, layout: Layout): Layout {
  layout.count[path] = rows.length;
  layout.order[path] = rows.map((_, index) => index);
  rows.forEach((row, index) =>
    listsOf(field).forEach((child) =>
      layoutOf(child, rowsOf(row[child.name]), `${path}.${index}.${child.name}`, layout),
    ),
  );
  return layout;
}

const GRIP = (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className={styles.grip}>
    {[4, 8, 12].flatMap((y) =>
      [5, 11].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" />),
    )}
  </svg>
);

// A list that holds lists, like a menu of sections of links, edited as one outline: the rows on
// the left, the chosen row's own fields on the right. Every row's fields stay in the form, so
// saving and clicking on the page work as before; only the chosen row's fields are shown.
// The chosen and opened rows, kept while the fields are drawn again after a save.
const remembered = new Map<string, { selected: string | null; open: Record<string, boolean> }>();

export function ItemsOutline({ field, value, path, products }: Props) {
  const top = rowsOf(value);
  const before = remembered.get(path);
  const [layout, setLayout] = useState<Layout>(() =>
    layoutOf(field, top, path, { count: {}, order: {}, removed: {} }),
  );
  const [selected, setSelected] = useState<string | null>(
    before?.selected ?? (top.length ? `${path}.0` : null),
  );
  const [open, setOpen] = useState<Record<string, boolean>>(
    () => before?.open ?? { [`${path}.0`]: true },
  );
  useEffect(() => {
    remembered.set(path, { selected, open });
  }, [path, selected, open]);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [dragging, setDragging] = useState<{ list: string; index: number } | null>(null);
  const picked = usePick()?.picked?.path;
  const [seenPick, setSeenPick] = useState(picked);

  // A part clicked on the page opens its row here.
  if (picked !== seenPick) {
    setSeenPick(picked);
    const row = picked?.startsWith(`${path}.`) ? rowHolding(picked, layout) : undefined;
    if (row) {
      setSelected(row);
      setOpen((was) => ({ ...was, ...ancestorsOf(row, path) }));
    }
  }

  const select = (row: string) => {
    setSelected(row);
    setOpen((was) => ({ ...was, ...ancestorsOf(row, path) }));
  };
  const add = (list: string) => {
    const index = layout.count[list] ?? 0;
    setLayout((was) => ({
      ...was,
      count: { ...was.count, [list]: index + 1 },
      order: { ...was.order, [list]: [...(was.order[list] ?? []), index] },
    }));
    select(`${list}.${index}`);
  };
  const move = (list: string, index: number, to: number) =>
    setLayout((was) => {
      const order = (was.order[list] ?? []).filter((at) => at !== index);
      order.splice(Math.max(0, Math.min(to, order.length)), 0, index);
      return { ...was, order: { ...was.order, [list]: order } };
    });
  const toggleRemoved = (row: string) =>
    setLayout((was) => ({ ...was, removed: { ...was.removed, [row]: !was.removed[row] } }));
  const remember = (event: FormEvent<HTMLDivElement>) => {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      setTyped((was) => ({ ...was, [target.name]: target.value }));
    }
  };

  const textAt = (row: string, data: Data, name: string | undefined) =>
    name ? (typed[`${row}.${name}`] ?? textOf(data[name])) : '';
  const shownRows = (list: string) =>
    (layout.order[list] ?? []).filter((index) => !layout.removed[`${list}.${index}`]);

  const tree = (list: ListField, rows: Data[], listPath: string, isTop: boolean) => (
    <ul className={styles.branch} role={isTop ? 'tree' : 'group'} aria-label={list.label}>
      {(layout.order[listPath] ?? []).map((index, position) => {
        const row = `${listPath}.${index}`;
        const data = rows[index] ?? {};
        const children = listsOf(list);
        const counts = children
          .map((child) => [child, shownRows(`${row}.${child.name}`).length] as const)
          .filter(([, count]) => count > 0);
        const link = textAt(row, data, 'href');
        const meta = counts.length
          ? counts
              .map(([child, count]) => `${count} ${nounOf(child, false)}${count === 1 ? '' : 's'}`)
              .join(' · ')
          : link;
        const inside = counts.length > 0;
        const expanded = open[row] === true && inside;
        const dropHere = dragging?.list === listPath && dragging.index !== index;
        return (
          <li
            key={row}
            role="treeitem"
            aria-selected={selected === row}
            aria-expanded={inside ? expanded : undefined}
          >
            <div
              className={styles.node}
              data-selected={selected === row || undefined}
              data-removed={layout.removed[row] || undefined}
              draggable
              onDragStart={() => setDragging({ list: listPath, index })}
              onDragEnd={() => setDragging(null)}
              onDragOver={(event: DragEvent) => {
                if (dropHere) event.preventDefault();
              }}
              onDrop={() => {
                if (dragging && dropHere) move(listPath, dragging.index, position);
              }}
            >
              {GRIP}
              {inside ? (
                <button
                  type="button"
                  className={styles.twist}
                  aria-label={expanded ? 'Fold away' : 'Show what is inside'}
                  onClick={() => setOpen((was) => ({ ...was, [row]: !expanded }))}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <path d={expanded ? 'M4 6l4 4 4-4' : 'M6 4l4 4-4 4'} />
                  </svg>
                </button>
              ) : (
                <span className={styles.twist} />
              )}
              <button type="button" className={styles.name} onClick={() => select(row)}>
                <span>{textAt(row, data, titleName(list)) || `New ${nounOf(list, isTop)}`}</span>
                {layout.removed[row] ? (
                  <small>Removed when you save</small>
                ) : (
                  meta && <small>{meta}</small>
                )}
              </button>
            </div>
            {expanded &&
              children.map((child) => (
                <div key={child.name} className={styles.children}>
                  {children.length > 1 && <p className={styles.childLabel}>{child.label}</p>}
                  {tree(child, rowsOf(data[child.name]), `${row}.${child.name}`, false)}
                </div>
              ))}
          </li>
        );
      })}
      <li role="none">
        <button type="button" className={styles.add} onClick={() => add(listPath)}>
          + Add {isTop ? 'an item' : `a ${nounOf(list, false)}`}
        </button>
      </li>
    </ul>
  );

  const panel = (
    list: ListField,
    rows: Data[],
    listPath: string,
    isTop: boolean,
    trail: string[],
  ) => {
    const order = layout.order[listPath] ?? [];
    return (
      <fieldset className={styles.rows}>
        <legend className={styles.quiet}>{list.label}</legend>
        {Array.from({ length: layout.count[listPath] ?? 0 }, (_, index) => {
          const row = `${listPath}.${index}`;
          const data = rows[index] ?? {};
          const position = order.indexOf(index);
          const current = selected === row;
          const removed = layout.removed[row] === true;
          return (
            <fieldset key={row} className={styles.rows} data-row="">
              <legend className={styles.quiet}>{textAt(row, data, titleName(list))}</legend>
              <input type="hidden" name={`${row}.__row`} value="" />
              <input type="hidden" name={`${row}.__order`} value={position} />
              {removed && <input type="hidden" name={`${row}.__remove`} value="on" />}
              <div className={styles.card} hidden={!current}>
                <div className={styles.cardHead}>
                  <p className={styles.eyebrow}>
                    {[...trail, `${nounOf(list, isTop)} ${position + 1} of ${order.length}`].join(
                      ' › ',
                    )}
                  </p>
                  <h3>{textAt(row, data, titleName(list)) || `New ${nounOf(list, isTop)}`}</h3>
                </div>
                {removed ? (
                  <p className={styles.notice}>
                    This {nounOf(list, isTop)} and everything in it go when you save.
                  </p>
                ) : (
                  <ContentFields
                    fields={ownFieldsOf(list)}
                    data={data}
                    prefix={row}
                    products={products}
                  />
                )}
                {!removed &&
                  listsOf(list).map((child) => {
                    const childPath = `${row}.${child.name}`;
                    const childRows = rowsOf(data[child.name]);
                    return (
                      <div key={child.name} className={styles.summary}>
                        <p className={styles.summaryLabel}>{child.label}</p>
                        {shownRows(childPath).length > 0 && (
                          <ul>
                            {shownRows(childPath).map((at) => (
                              <li key={at}>
                                <button type="button" onClick={() => select(`${childPath}.${at}`)}>
                                  {textAt(
                                    `${childPath}.${at}`,
                                    childRows[at] ?? {},
                                    titleName(child),
                                  ) || `New ${nounOf(child, false)}`}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                        <button type="button" className={styles.add} onClick={() => add(childPath)}>
                          + Add a {nounOf(child, false)}
                        </button>
                      </div>
                    );
                  })}
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => toggleRemoved(row)}
                  >
                    {removed ? 'Keep it' : `Remove this ${nounOf(list, isTop)}`}
                  </button>
                  <span className={styles.moves}>
                    <button
                      type="button"
                      disabled={position <= 0}
                      onClick={() => move(listPath, index, position - 1)}
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      disabled={position >= order.length - 1}
                      onClick={() => move(listPath, index, position + 1)}
                    >
                      Move down
                    </button>
                  </span>
                </div>
              </div>
              {listsOf(list).map((child) => (
                <div
                  key={child.name}
                  data-field={`${row}.${child.name}`}
                  data-kind="items"
                  data-label={child.label}
                >
                  {panel(child, rowsOf(data[child.name]), `${row}.${child.name}`, false, [
                    ...trail,
                    textAt(row, data, titleName(list)) || `New ${nounOf(list, isTop)}`,
                  ])}
                </div>
              ))}
            </fieldset>
          );
        })}
      </fieldset>
    );
  };

  return (
    <div className={styles.outline} onInput={remember}>
      <div className={styles.head}>
        <h3>{field.label}</h3>
        {field.help && <p>{field.help}</p>}
      </div>
      <div className={styles.layout}>
        <div className={styles.tree}>
          <p className={styles.eyebrow}>Outline · drag to reorder, click to change</p>
          {tree(field, top, path, true)}
        </div>
        <div className={styles.panel}>
          {selected === null && (
            <p className={styles.notice}>Add an item to start the {field.label.toLowerCase()}.</p>
          )}
          {panel(field, top, path, true, [])}
        </div>
      </div>
    </div>
  );
}

// The deepest row a field belongs to.
function rowHolding(field: string, layout: Layout): string | undefined {
  return Object.keys(layout.count)
    .flatMap((list) =>
      Array.from({ length: layout.count[list] ?? 0 }, (_, index) => `${list}.${index}`),
    )
    .filter((row) => field.startsWith(`${row}.`))
    .sort((a, b) => b.length - a.length)[0];
}

// Every row above this one, so the outline opens down to it.
function ancestorsOf(row: string, root: string): Record<string, boolean> {
  const open: Record<string, boolean> = {};
  const parts = row.slice(root.length + 1).split('.');
  for (let end = 1; end <= parts.length; end += 2) {
    open[`${root}.${parts.slice(0, end).join('.')}`] = true;
  }
  return open;
}
