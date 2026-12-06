'use client';

import { useEffect, useRef, useState } from 'react';
import { stagePreview } from '../actions';
import styles from './LivePreview.module.css';
import {
  EDIT,
  editableAt,
  foldSection,
  formSections,
  makeTypeable,
  markPage,
  markSections,
  PAGE_STYLE,
  sectionAt,
  setHover,
  showNewPhoto,
  showOpenSection,
  showPicked,
  targetsIn,
  typedValue,
} from './page-picker';
import { usePick } from './PickContext';

type View = 'draft' | 'live';
type Device = 'desktop' | 'phone';
type State = 'updating' | 'ready' | 'failed';

const WIDTH: Record<Device, number> = { desktop: 1280, phone: 390 };
const PAUSE = 700;

const STATE_TEXT: Record<State, string> = {
  updating: 'Updating…',
  ready: 'Up to date',
  failed: 'Could not update. Keep typing to try again.',
};

interface Props {
  livePath: string | null;
  // A content entry whose draft is sent for the preview as it is typed.
  documentId?: string;
  // Or a page shown as it is, such as a product's, whose words change in place as they are typed.
  src?: string;
  // The form being edited, when the preview sits outside it.
  formId?: string;
}

// The real page beside the form. A moment after typing stops, what is in the form is sent for
// the preview only, and the page redraws in the same spot.
const isElement = (node: EventTarget | null): node is Element =>
  node !== null && 'closest' in node && typeof node.closest === 'function';

type Field = HTMLInputElement | HTMLTextAreaElement;

const formOf = (from: HTMLElement | null, formId?: string): HTMLFormElement | null => {
  const found = formId ? document.getElementById(formId) : from?.closest('form');
  return found instanceof HTMLFormElement ? found : null;
};

const fieldIn = (form: HTMLFormElement, path: string): Field | null => {
  const element = form.elements.namedItem(path);
  return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
    ? element
    : null;
};

// Changes a form field the way typing would, so the form keeps what was typed on the page.
function setField(field: Field, value: string) {
  const prototype =
    field instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(field, value);
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

interface LinkBox {
  hrefPath: string;
  field: Field;
  top: number;
  left: number;
}

// A link on the page preview as a path on the site, or nothing for links elsewhere.
function sitePath(href: string): string | null {
  try {
    const url = new URL(href);
    if (url.origin !== window.location.origin || url.pathname.startsWith('/preview/')) return null;
    return url.pathname;
  } catch {
    return null;
  }
}

export function LivePreview({ documentId, livePath, src, formId }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>('draft');
  const [device, setDevice] = useState<Device>('desktop');
  const [state, setState] = useState<State>('updating');
  const [version, setVersion] = useState(src ? 1 : 0);
  // The version on screen; a newer one loads underneath and fades in once it is ready.
  const [shown, setShown] = useState(version);
  // A draft the page can't be drawn from yet is never put on screen over the last good one.
  const [skipped, setSkipped] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState<Document | null>(null);
  const newPhotos = useRef(new Map<string, string>());
  const pick = usePick();
  const pickedPath = pick?.picked?.path ?? null;
  const onPage = pick?.onPage ?? false;
  const openSection = pick?.openSection ?? null;
  const onPageNow = useRef(onPage);
  const frame = useRef<HTMLIFrameElement>(null);
  const [linkBox, setLinkBox] = useState<LinkBox | null>(null);

  useEffect(() => {
    const element = screen.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const form = formOf(panel.current, formId);
    if (!form) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let latest = 0;

    if (src) return;
    const stage = async () => {
      const attempt = ++latest;
      setState('updating');
      const data = new FormData(form);
      for (const [name, value] of [...data.entries()]) {
        if (value instanceof File) data.delete(name);
      }
      const ok = await stagePreview(data).catch(() => false);
      if (attempt !== latest) return;
      if (ok) setVersion((current) => current + 1);
      else setState('failed');
    };

    // While typing on the page, the page already shows the words; it is redrawn afterwards.
    const later = () => {
      if (onPageNow.current) return;
      clearTimeout(timer);
      timer = setTimeout(stage, PAUSE);
    };

    void stage();
    form.addEventListener('input', later);
    form.addEventListener('change', later);
    return () => {
      clearTimeout(timer);
      form.removeEventListener('input', later);
      form.removeEventListener('change', later);
    };
  }, [src, formId]);

  useEffect(() => {
    const form = formOf(panel.current, formId);
    if (!form) return;
    const photos = newPhotos.current;
    const chosen = (event: Event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
      const path = input.name.replace(/\.file$/, '');
      const file = input.files?.[0];
      const old = photos.get(path);
      if (old) URL.revokeObjectURL(old);
      if (file) photos.set(path, URL.createObjectURL(file));
      else photos.delete(path);
      const thumbnail = form.querySelector<HTMLImageElement>(
        `[data-field="${CSS.escape(path)}"] img`,
      );
      const shown = photos.get(path);
      if (thumbnail && shown) thumbnail.src = shown;
    };
    form.addEventListener('change', chosen, true);
    return () => {
      form.removeEventListener('change', chosen, true);
      photos.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [formId]);

  useEffect(() => {
    const form = formOf(panel.current, formId);
    if (!page || !form || !pick) return;
    const style = page.createElement('style');
    style.textContent = PAGE_STYLE;
    page.head.append(style);
    markPage(page, targetsIn(form));
    markSections(page, formSections(form));
    makeTypeable(page, onPageNow.current);
    newPhotos.current.forEach((url, path) => showNewPhoto(page, path, url));

    const labelOf = (path: string) => {
      const field = form.querySelector<HTMLElement>(`[data-field="${CSS.escape(path)}"]`);
      const label = field?.dataset.label ?? 'This part';
      const row = field?.closest<HTMLElement>('[data-row]');
      const list = row?.parentElement?.closest<HTMLElement>('[data-field]');
      if (!row || !list) return label;
      const rows = [...list.querySelectorAll('[data-row]')].filter(
        (each) => each.parentElement?.closest('[data-field]') === list,
      );
      const number = rows.indexOf(row) + 1;
      return `${list.dataset.label} ${number} · ${label}`;
    };
    const move = (event: MouseEvent) =>
      setHover(page, editableAt(page, event.clientX, event.clientY));
    const click = (event: MouseEvent) => {
      const found = editableAt(page, event.clientX, event.clientY);
      // The page is in a frame with its own window, so its elements fail `instanceof Element` here.
      const target = isElement(event.target) ? event.target : null;
      const link = target?.closest('a');
      if (found) {
        event.preventDefault();
        event.stopPropagation();
        const path = found.getAttribute(EDIT) ?? '';
        if (onPageNow.current && found.tagName !== 'IMG') {
          showLinkBox(found, path);
          return;
        }
        pick.setOnPage(false);
        pick.pick({ path, label: labelOf(path) });
        pick.setShowAll(false);
        return;
      }
      if (target?.closest('a, form')) {
        event.preventDefault();
        event.stopPropagation();
      }
      setLinkBox(null);
      const path = link ? sitePath(link.href) : null;
      const section = sectionAt(target);
      if (path && !onPageNow.current) pick.follow(path);
      else if (section !== null) {
        pick.pick(null);
        pick.setOpenSection(section);
      } else if (!target?.closest('button')) pick.miss();
    };
    // A button or link typed on the page also says where it goes, from the form's own field.
    const showLinkBox = (element: HTMLElement, path: string) => {
      const hrefPath = path.replace(/\.(label|title|text)$/, '.href');
      const view = frame.current?.getBoundingClientRect();
      const host = screen.current?.getBoundingClientRect();
      const field = fieldIn(form, hrefPath);
      if (!element.closest('a') || hrefPath === path || !field || !view || !host) {
        setLinkBox(null);
        return;
      }
      const box = element.getBoundingClientRect();
      const zoom = view.width / (page.documentElement.clientWidth || view.width);
      setLinkBox({
        hrefPath,
        field,
        top: view.top - host.top + box.bottom * zoom + 8,
        left: Math.max(8, view.left - host.left + box.left * zoom),
      });
    };
    const typed = (event: Event) => {
      const element = isElement(event.target)
        ? event.target.closest<HTMLElement>(`[${EDIT}][contenteditable]`)
        : null;
      const field = element && fieldIn(form, element.getAttribute(EDIT) ?? '');
      if (element && field) setField(field, typedValue(element, field.value));
    };
    const submit = (event: Event) => event.preventDefault();
    page.addEventListener('mousemove', move);
    page.addEventListener('click', click, true);
    page.addEventListener('submit', submit, true);
    page.addEventListener('input', typed);
    return () => {
      page.removeEventListener('input', typed);
      page.removeEventListener('mousemove', move);
      page.removeEventListener('click', click, true);
      page.removeEventListener('submit', submit, true);
      style.remove();
    };
    // The page is marked once per load; picking only changes what is outlined.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  useEffect(() => {
    const form = formOf(panel.current, formId);
    if (!page || !form) return;
    const folded = new Map<number, boolean>();
    const fold = (event: Event) => {
      const box = event.target;
      if (!(box instanceof HTMLInputElement) || box.type !== 'checkbox') return;
      if (!box.name.startsWith('data.hide')) return;
      const group = box.closest<HTMLElement>('[data-section-group]');
      if (!group) return;
      const index = Number(group.dataset.sectionGroup);
      if (folded.get(index) === box.checked) return;
      folded.set(index, box.checked);
      void foldSection(page, index, box.checked);
    };
    form.addEventListener('change', fold);
    return () => form.removeEventListener('change', fold);
  }, [page, formId]);

  useEffect(() => {
    if (page) showPicked(page, pickedPath);
  }, [page, pickedPath]);

  useEffect(() => {
    if (page) showOpenSection(page, openSection);
  }, [page, openSection]);

  // Words typed in the panel replace the same words on the page straight away.
  useEffect(() => {
    const form = formOf(panel.current, formId);
    if (!page || !form) return;
    const shown = new Map(targetsIn(form).map((target) => [target.path, target.texts[0] ?? '']));
    const patch = (event: Event) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
      if (onPageNow.current || !shown.has(field.name)) return;
      const before = shown.get(field.name) ?? '';
      page
        .querySelectorAll<HTMLElement>(`[${EDIT}="${CSS.escape(field.name)}"]`)
        .forEach((element) => {
          if (element.tagName === 'IMG') return;
          if ((element.textContent ?? '').replace(/\s+/g, ' ').trim().toLowerCase() === before) {
            element.textContent = field.value;
          }
        });
      shown.set(field.name, field.value.replace(/\s+/g, ' ').trim().toLowerCase());
    };
    form.addEventListener('input', patch);
    return () => form.removeEventListener('input', patch);
  }, [page, formId]);

  // Typing on the page switches the words to typeable; leaving it redraws the page from the form.
  useEffect(() => {
    const was = onPageNow.current;
    onPageNow.current = onPage;
    if (page) makeTypeable(page, onPage);
    if (was && !onPage) formOf(panel.current, formId)?.dispatchEvent(new Event('input'));
  }, [page, onPage, formId]);

  const showing =
    view === 'live' && livePath ? livePath : (src ?? `/preview/${documentId ?? ''}/?v=${version}`);
  const pageWidth = WIDTH[device];
  const scale = size.width > 0 ? Math.min(1, size.width / pageWidth) : 1;
  const frameSrc = (each: number) => src ?? `/preview/${documentId ?? ''}/?v=${each}`;
  const frameStyle = {
    width: pageWidth,
    height: size.height / scale,
    transform: `scale(${scale})`,
  };

  return (
    <div ref={panel} className={styles.panel}>
      <div className={styles.toolbar}>
        <div className={styles.segment} role="group" aria-label="Show">
          <button type="button" aria-pressed={view === 'draft'} onClick={() => setView('draft')}>
            Your draft
          </button>
          <button
            type="button"
            aria-pressed={view === 'live'}
            onClick={() => {
              setView('live');
              setPage(null);
            }}
            disabled={!livePath}
            title={livePath ? undefined : 'Not on the site yet'}
          >
            Live now
          </button>
        </div>
        <div className={styles.segment} role="group" aria-label="Screen size">
          <button
            type="button"
            aria-pressed={device === 'desktop'}
            onClick={() => setDevice('desktop')}
          >
            Desktop
          </button>
          <button
            type="button"
            aria-pressed={device === 'phone'}
            onClick={() => setDevice('phone')}
          >
            Phone
          </button>
        </div>
        <p
          className={styles.state}
          data-state={view === 'live' ? 'ready' : state}
          aria-live="polite"
        >
          {view === 'live' ? 'What shoppers see now' : STATE_TEXT[state]}
        </p>
        <a href={showing} target="_blank" rel="noreferrer" className={styles.open}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
          <span className={styles.hidden}>Open the preview in a new tab</span>
        </a>
      </div>

      <div ref={screen} className={styles.screen} data-device={device}>
        {view === 'live' ? (
          <iframe
            ref={frame}
            key="live"
            src={showing}
            title="The page as it is now"
            className={styles.frame}
            style={frameStyle}
          />
        ) : version > 0 ? (
          <div className={styles.stack}>
            {[...new Set([shown, version])]
              .filter((each) => each > 0 && each !== skipped)
              .map((each) => (
                <iframe
                  ref={each === shown ? frame : undefined}
                  key={each}
                  src={frameSrc(each)}
                  title="Preview of your draft"
                  className={styles.frame}
                  data-incoming={each !== shown || undefined}
                  aria-hidden={each !== shown || undefined}
                  tabIndex={each !== shown ? -1 : undefined}
                  onLoad={(event) => {
                    if (each !== version) return;
                    const page = event.currentTarget.contentDocument;
                    if (shown > 0 && page?.querySelector('[data-preview-not-ready]')) {
                      setSkipped(each);
                      setState('ready');
                      return;
                    }
                    setShown(each);
                    setState((current) => (current === 'failed' ? current : 'ready'));
                    setPage(page);
                  }}
                  style={frameStyle}
                />
              ))}
          </div>
        ) : (
          <div className={styles.loading} aria-busy="true" aria-label="Getting the preview ready">
            <span className={styles.bone} data-size="bar" />
            <span className={styles.bone} data-size="hero" />
            <span className={styles.bone} data-size="title" />
            <span className={styles.bone} data-size="block" />
          </div>
        )}
        {onPage && linkBox && (
          <LinkGoesTo key={linkBox.hrefPath} box={linkBox} close={() => setLinkBox(null)} />
        )}
      </div>
    </div>
  );
}

function LinkGoesTo({ box, close }: { box: LinkBox; close: () => void }) {
  const { field } = box;
  return (
    <div
      className={styles.linkBox}
      style={{ top: box.top, left: box.left }}
      role="dialog"
      aria-label="Where this link goes"
    >
      <label className={styles.linkLabel}>
        Goes to
        <input
          defaultValue={field.value}
          onChange={(event) => setField(field, event.currentTarget.value)}
          placeholder="/porcelain-paving/"
          className={styles.linkInput}
        />
      </label>
      <button type="button" onClick={close} className={styles.linkDone}>
        Done
      </button>
    </div>
  );
}
