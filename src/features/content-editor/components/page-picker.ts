// Links what is drawn in the preview to the form field it came from, by matching the words and
// photos on the page to the values in the form.

export const EDIT = 'data-edit-path';
const HOVER = 'data-edit-hover';
const PICKED = 'data-edit-picked';
const PICKABLE_KINDS = new Set(['text', 'textarea', 'list', 'image']);
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'svg']);

export interface Target {
  path: string;
  label: string;
  texts: string[];
  src?: string;
  // The words beside a photo in the same list row, such as its title, to tell apart two places
  // that use the same photo.
  nearby: string[];
}

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();

const inputValue = (form: HTMLFormElement, name: string) => {
  const element = form.elements.namedItem(name);
  return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
    ? element.value
    : '';
};

export function targetsIn(form: HTMLFormElement): Target[] {
  return [...form.querySelectorAll<HTMLElement>('[data-field]')].flatMap((wrapper): Target[] => {
    const { field: path = '', kind = '', label = '' } = wrapper.dataset;
    if (!PICKABLE_KINDS.has(kind) || wrapper.closest('[data-extra]')) return [];
    if (kind === 'image') {
      const src = inputValue(form, `${path}.src`);
      const nearby = textsBeside(form, wrapper);
      return src ? [{ path, label, texts: [], src: sourceKey(src, document.baseURI), nearby }] : [];
    }
    const texts = textsOf(inputValue(form, path));
    return texts.length > 0 ? [{ path, label, texts, nearby: [] }] : [];
  });
}

const textsOf = (value: string) =>
  [value, ...value.split(/\n+/)].map(tidy).filter((text) => text.length > 1);

function textsBeside(form: HTMLFormElement, wrapper: HTMLElement): string[] {
  const row = wrapper.closest('[data-row]');
  if (!row) return [];
  return [...row.querySelectorAll<HTMLElement>('[data-kind=text], [data-kind=textarea]')].flatMap(
    (field) => textsOf(inputValue(form, field.dataset.field ?? '')),
  );
}

// next/image serves photos through /_next/image?url=…, so compare the photo it was asked for.
function sourceKey(src: string, base: string): string {
  try {
    const url = new URL(src, base);
    const original = /^\/_next\/image\/?$/.test(url.pathname) ? url.searchParams.get('url') : null;
    return original ? sourceKey(original, base) : `${url.host}${url.pathname}`;
  } catch {
    return src;
  }
}

// A heading usually beats a name with the same words, as the heading is what the page shows.
const weight = (target: Target) => (/heading|title/i.test(target.label) ? 1 : 0);

export function markPage(doc: Document, targets: Target[]) {
  const byText = new Map<string, Target>();
  for (const target of targets) {
    for (const text of target.texts) {
      const seen = byText.get(text);
      if (!seen || weight(target) > weight(seen)) byText.set(text, target);
    }
  }
  const bySource = new Map<string, Target[]>();
  for (const target of targets) {
    if (target.src) bySource.set(target.src, [...(bySource.get(target.src) ?? []), target]);
  }

  doc.querySelectorAll(`[${EDIT}]`).forEach((element) => element.removeAttribute(EDIT));
  for (const element of doc.body.querySelectorAll<HTMLElement>('*')) {
    if (SKIP_TAGS.has(element.tagName)) continue;
    if (element.tagName === 'IMG') {
      const image = element as HTMLImageElement;
      const found = bySource.get(sourceKey(image.currentSrc || image.src, doc.baseURI)) ?? [];
      const target = found.length === 1 ? found[0] : closestByWords(image, found);
      if (target) element.setAttribute(EDIT, target.path);
      continue;
    }
    const text = tidy(element.textContent ?? '');
    const target = byText.get(text);
    const sameAsChild = [...element.children].some(
      (child) => tidy(child.textContent ?? '') === text,
    );
    if (target && !sameAsChild) element.setAttribute(EDIT, target.path);
  }
}

// The row whose longest bit of text appears in this part of the page.
function bestMatch(text: string, targets: Target[]): Target | undefined {
  let best: Target | undefined;
  let longest = 0;
  for (const target of targets) {
    for (const words of target.nearby) {
      if (words.length > longest && text.includes(words)) {
        best = target;
        longest = words.length;
      }
    }
  }
  return best;
}

// The photo belongs to the row whose words sit closest to it, looking no further than its own
// section of the page; a photo with no row of its own, like a page's header photo, is the rest.
function closestByWords(image: HTMLElement, targets: Target[]): Target | undefined {
  for (let node = image.parentElement; node && !/^(MAIN|BODY)$/.test(node.tagName);) {
    const target = bestMatch(tidy(node.textContent ?? ''), targets);
    if (target) return target;
    if (/^(SECTION|HEADER|ARTICLE)$/.test(node.tagName)) break;
    node = node.parentElement;
  }
  return targets.find((one) => one.nearby.length === 0);
}

// Photos that take turns sit on top of each other; only the one showing can be picked.
function isShowing(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  for (let node: Element | null = element; node && view; node = node.parentElement) {
    const style = view.getComputedStyle(node);
    if (Number(style.opacity) < 0.5 || style.visibility === 'hidden') return false;
  }
  return true;
}

// A card's link stretches over the whole card, so a word counts only where it is drawn.
function covers(element: Element, x: number, y: number) {
  const box = element.getBoundingClientRect();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

// Overlays such as a caption over a photo sit above it, so look through them for something to edit.
export function editableAt(doc: Document, x: number, y: number): HTMLElement | null {
  for (const element of doc.elementsFromPoint(x, y)) {
    const found = element.closest<HTMLElement>(`[${EDIT}]`);
    if (found && isShowing(found) && covers(found, x, y)) return found;
  }
  return null;
}

export function setHover(doc: Document, element: HTMLElement | null) {
  doc.querySelectorAll(`[${HOVER}]`).forEach((other) => other.removeAttribute(HOVER));
  element?.setAttribute(HOVER, '');
}

export function showPicked(doc: Document, path: string | null) {
  doc.querySelectorAll(`[${PICKED}]`).forEach((element) => element.removeAttribute(PICKED));
  if (!path) return;
  doc
    .querySelectorAll(`[${EDIT}="${CSS.escape(path)}"]`)
    .forEach((element) => element.setAttribute(PICKED, ''));
}

export function showNewPhoto(doc: Document, path: string, url: string) {
  doc.querySelectorAll<HTMLImageElement>(`img[${EDIT}="${CSS.escape(path)}"]`).forEach((image) => {
    image.removeAttribute('srcset');
    image.src = url;
  });
}

const SECTION = 'data-edit-section';
const SECTION_OPEN = 'data-edit-section-open';
const TYPEABLE = 'data-edit-text';

export interface FormSection {
  index: number;
  name: string;
  paths: string[];
}

// The sections of the form, and the fields in each, so the page's own sections can be labelled.
export function formSections(form: HTMLFormElement): FormSection[] {
  return [...form.querySelectorAll<HTMLElement>('[data-section-group]')].map((group) => ({
    index: Number(group.dataset.sectionGroup),
    name: group.dataset.sectionName ?? '',
    paths: [...group.querySelectorAll<HTMLElement>('[data-field]')].map(
      (field) => field.dataset.field ?? '',
    ),
  }));
}

const inSection = (path: string, section: FormSection) =>
  section.paths.some((field) => path === field || path.startsWith(`${field}.`));

// Numbers each part of the page after the form section its words come from, like 04 Why Talasey.
export function markSections(doc: Document, sections: FormSection[]) {
  doc.querySelectorAll(`[${SECTION}]`).forEach((element) => {
    element.removeAttribute(SECTION);
    element.removeAttribute('data-edit-section-name');
  });
  for (const section of sections) {
    // Only the page's own content: the shop's header and footer can share words with it.
    const content = doc.querySelector('main') ?? doc.body;
    const first = [...content.querySelectorAll<HTMLElement>(`[${EDIT}]`)].find((element) =>
      inSection(element.getAttribute(EDIT) ?? '', section),
    );
    const block =
      first?.closest<HTMLElement>('section, aside') ??
      [...content.children].find((child): child is HTMLElement => !!first && child.contains(first));
    if (!block || block.hasAttribute(SECTION)) continue;
    block.setAttribute(SECTION, String(section.index));
    block.setAttribute(
      'data-edit-section-name',
      `${String(section.index + 1).padStart(2, '0')}  ${section.name}`,
    );
  }
}

const FOLDING = 'data-edit-folding';
const SKELETON_MS = 420;
const FOLD_MS = 380;
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function resize(block: HTMLElement, from: string, to: string, ms: number) {
  block.style.overflow = 'hidden';
  return block
    .animate(
      [
        { height: from, opacity: from === '0px' ? 0 : 1 },
        { height: to, opacity: to === '0px' ? 0 : 1 },
      ],
      { duration: ms, easing: EASE },
    )
    .finished.catch(() => undefined)
    .finally(() => {
      block.style.overflow = '';
    });
}

// Hiding a section: it turns into a skeleton, then folds away. Showing one: it unfolds as a
// skeleton and the section appears in its place. A section hidden before the page loaded has
// nothing to unfold, so a skeleton stands in until the page redraws with it.
export async function foldSection(doc: Document, index: number, hidden: boolean) {
  const still = doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ms = (value: number) => (still ? 0 : value);
  let block = doc.querySelector<HTMLElement>(`[${SECTION}="${index}"]`);
  if (!block && hidden) return;
  if (!block) {
    const before = [...doc.querySelectorAll<HTMLElement>(`[${SECTION}]`)]
      .filter((each) => Number(each.getAttribute(SECTION)) < index)
      .pop();
    block = doc.createElement('section');
    block.setAttribute(SECTION, String(index));
    block.setAttribute(FOLDING, '');
    block.style.height = '22rem';
    if (before) before.after(block);
    else (doc.querySelector('main') ?? doc.body).prepend(block);
    await resize(block, '0px', '22rem', ms(FOLD_MS));
    return;
  }
  block.getAnimations().forEach((animation) => animation.cancel());
  block.setAttribute(FOLDING, '');
  if (hidden) {
    await pause(ms(SKELETON_MS));
    await resize(block, `${block.offsetHeight}px`, '0px', ms(FOLD_MS));
    block.style.display = 'none';
    block.removeAttribute(FOLDING);
    return;
  }
  block.style.display = '';
  await resize(block, '0px', `${block.scrollHeight}px`, ms(FOLD_MS));
  block.setAttribute(FOLDING, 'out');
  await pause(ms(200));
  block.removeAttribute(FOLDING);
}

export const sectionAt = (element: Element | null): number | null => {
  const block = element?.closest(`[${SECTION}]`);
  return block ? Number(block.getAttribute(SECTION)) : null;
};

export function showOpenSection(doc: Document, index: number | null) {
  doc
    .querySelectorAll(`[${SECTION_OPEN}]`)
    .forEach((element) => element.removeAttribute(SECTION_OPEN));
  if (index === null) return;
  const block = doc.querySelector(`[${SECTION}="${index}"]`);
  block?.setAttribute(SECTION_OPEN, '');
  block?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// Lets the words on the page be typed over. Only the innermost marked text, never photos.
export function makeTypeable(doc: Document, on: boolean) {
  for (const element of doc.querySelectorAll<HTMLElement>(`[${EDIT}]`)) {
    if (!on) {
      element.removeAttribute('contenteditable');
      element.removeAttribute(TYPEABLE);
      continue;
    }
    if (element.tagName === 'IMG' || element.querySelector(`[${EDIT}]`)) continue;
    element.setAttribute('contenteditable', 'plaintext-only');
    element.setAttribute('spellcheck', 'true');
    element.setAttribute(TYPEABLE, tidy(element.textContent ?? ''));
  }
}

// The field's new value once the words shown on the page change: the whole value, or the one
// line of a list that the page shows on its own.
export function typedValue(element: HTMLElement, value: string): string {
  const before = element.getAttribute(TYPEABLE) ?? '';
  const typed = (element.innerText ?? '').replace(/\s*\n\s*/g, ' ').trim();
  element.setAttribute(TYPEABLE, tidy(typed));
  if (tidy(value) === before || !value.includes('\n')) return typed;
  return value
    .split('\n')
    .map((line) => (tidy(line) === before ? typed : line))
    .join('\n');
}

export const PAGE_STYLE = `
  [${EDIT}] { cursor: pointer; }
  [${HOVER}] { outline: 2px dashed #6b3a8c; outline-offset: 3px; }
  [${PICKED}] { outline: 3px solid #3d1a55; outline-offset: 3px; }
  img[${HOVER}], img[${PICKED}] { outline-offset: -3px; }
  [${SECTION}] { position: relative; }
  [${SECTION}]::before {
    content: attr(data-edit-section-name); position: absolute; z-index: 30; top: 6px; left: 6px;
    padding: 3px 8px; background: #fff; color: #6A1F62; font: 600 12px/1.3 system-ui, sans-serif;
    letter-spacing: .02em; white-space: pre; pointer-events: none; box-shadow: 0 0 0 1px #E4DED8;
  }
  [${SECTION_OPEN}] { outline: 2px solid #6A1F62; outline-offset: -2px; }
  [${SECTION_OPEN}]::before { background: #6A1F62; color: #fff; box-shadow: none; }
  [${FOLDING}] { position: relative; }
  [${FOLDING}]::after {
    content: ''; position: absolute; inset: 0; z-index: 40; pointer-events: none;
    background:
      linear-gradient(100deg, transparent 30%, rgb(255 255 255 / .6) 50%, transparent 70%) 0 0 / 60% 100% no-repeat,
      linear-gradient(#e7dfd8, #e7dfd8) 8% 16% / 18% 10px no-repeat,
      linear-gradient(#e7dfd8, #e7dfd8) 8% 26% / 52% 26px no-repeat,
      linear-gradient(#efe8e2, #efe8e2) 8% 42% / 20% 12px no-repeat,
      linear-gradient(#efe8e2, #efe8e2) 36% 42% / 20% 12px no-repeat,
      linear-gradient(#efe8e2, #efe8e2) 64% 42% / 20% 12px no-repeat,
      linear-gradient(#f1ebe6, #f1ebe6) 8% 78% / 24% 34% no-repeat,
      linear-gradient(#f1ebe6, #f1ebe6) 38% 78% / 24% 34% no-repeat,
      linear-gradient(#f1ebe6, #f1ebe6) 68% 78% / 24% 34% no-repeat,
      #f8f5f2;
    animation: edit-skeleton-in .18s ease-out both, edit-shimmer 1.2s linear infinite;
  }
  [${FOLDING}='out']::after { animation: edit-skeleton-out .2s ease-in both; }
  @keyframes edit-skeleton-in { from { opacity: 0; } }
  @keyframes edit-skeleton-out { to { opacity: 0; } }
  @keyframes edit-shimmer {
    from { background-position: -80% 0, 8% 16%, 8% 26%, 8% 42%, 36% 42%, 64% 42%, 8% 78%, 38% 78%, 68% 78%; }
    to { background-position: 180% 0, 8% 16%, 8% 26%, 8% 42%, 36% 42%, 64% 42%, 8% 78%, 38% 78%, 68% 78%; }
  }
  @media (prefers-reduced-motion: reduce) { [${FOLDING}]::after { animation: none; } }
  [contenteditable] { cursor: text; }
  [contenteditable]:hover { outline: 1px dashed #6A1F62; outline-offset: 3px; }
  [contenteditable]:focus { outline: 2px solid #6A1F62; outline-offset: 3px; }
`;
