'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Button,
  ComboBox,
  Header,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Popover,
} from 'react-aria-components';
import { SearchIcon } from '@/ui/icons';
import { NO_SUGGESTIONS, typedStart, type HeaderSuggestions } from '../header-suggestions';
import styles from './HeaderSearch.module.css';

const DELAY_MS = 150;
const MIN_QUERY = 2;

const searchHref = (query: string) => `/search/?q=${encodeURIComponent(query)}`;

const hasAny = ({ searches, categories, help, products }: HeaderSuggestions) =>
  searches.length + categories.length + help.length + products.length > 0;

// The part of a finished search that wasn't typed is in bold, since the shopper knows the rest.
function Finished({ phrase, query }: { phrase: string; query: string }) {
  const typed = typedStart(query);
  return (
    <>
      {phrase.slice(0, typed.length)}
      <b>{phrase.slice(typed.length)}</b>
    </>
  );
}

// The page darkens below the search box while suggestions are open, so they stand out.
function Scrim({ below }: { below: HTMLElement | null }) {
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    if (!below) return;
    const place = () => setTop(below.getBoundingClientRect().bottom);
    place();
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [below]);
  if (top === null) return null;
  return createPortal(
    <div className={styles.scrim} style={{ top }} aria-hidden="true" />,
    document.body,
  );
}

// Finished searches, the categories the matches sit in, guides and help, and the top products
// as the shopper types; Enter or "See all" goes to the full results. Without JavaScript the
// field is a plain GET form to /search/.
export function HeaderSearch({
  defaultQuery = '',
  autoFocus,
}: {
  defaultQuery?: string;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<HTMLFormElement | null>(null);
  const [query, setQuery] = useState(defaultQuery);
  const [found, setFound] = useState<{ query: string; suggestions: HeaderSuggestions }>({
    query: '',
    suggestions: NO_SUGGESTIONS,
  });
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef<AbortController>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const lookUp = (typed: string) => {
    clearTimeout(timer.current);
    const wanted = typed.trim();
    if (wanted.length < MIN_QUERY) {
      setFound({ query: '', suggestions: NO_SUGGESTIONS });
      return;
    }
    timer.current = setTimeout(async () => {
      latest.current?.abort();
      const controller = new AbortController();
      latest.current = controller;
      try {
        const response = await fetch(`/api/search/?q=${encodeURIComponent(wanted)}`, {
          signal: controller.signal,
        });
        if (response.ok) {
          setFound({ query: wanted, suggestions: (await response.json()) as HeaderSuggestions });
        }
      } catch {
        // A newer query replaced this one, or the network dropped: keep what is shown.
      }
    }, DELAY_MS);
  };

  const submit = () => {
    if (query.trim()) router.push(searchHref(query.trim()));
  };

  const { suggestions } = found;
  const showing = open && hasAny(suggestions);

  return (
    <form
      ref={setForm}
      role="search"
      action="/search/"
      method="get"
      className={styles.search}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <ComboBox
        inputValue={query}
        onInputChange={(value) => {
          setQuery(value);
          lookUp(value);
        }}
        onSelectionChange={(key) => {
          if (typeof key === 'string') router.push(key);
        }}
        onOpenChange={setOpen}
        defaultFilter={() => true}
        allowsCustomValue
        allowsEmptyCollection
        autoFocus={autoFocus}
        menuTrigger="input"
        className={styles.combo}
      >
        <Label className={styles.label}>Search products</Label>
        <div className={styles.box}>
          <Input
            name="q"
            className={styles.input}
            placeholder="Paving, decking, planters…"
            onKeyDown={(event) => {
              // Enter with no suggestion highlighted searches for what was typed.
              if (
                event.key !== 'Enter' ||
                event.currentTarget.getAttribute('aria-activedescendant')
              ) {
                return;
              }
              event.preventDefault();
              submit();
            }}
          />
          <Button type="submit" className={styles.submit} aria-label="Search">
            <SearchIcon />
          </Button>
        </div>
        <Popover className={styles.popover} offset={8} placement="bottom start">
          <ListBox className={styles.list} aria-label="Suggestions">
            {suggestions.searches.length > 0 && (
              <ListBoxSection className={styles.side}>
                <Header className={styles.heading}>Searches</Header>
                {suggestions.searches.map((phrase) => (
                  <ListBoxItem
                    key={phrase}
                    id={searchHref(phrase)}
                    textValue={phrase}
                    className={styles.item}
                  >
                    <Finished phrase={phrase} query={found.query} />
                  </ListBoxItem>
                ))}
              </ListBoxSection>
            )}
            {suggestions.categories.length > 0 && (
              <ListBoxSection className={styles.side}>
                <Header className={styles.heading}>In categories</Header>
                {suggestions.categories.map(({ label, href }) => (
                  <ListBoxItem
                    key={href}
                    id={href}
                    textValue={label}
                    className={`${styles.item} ${styles.category}`}
                  >
                    {label}
                  </ListBoxItem>
                ))}
              </ListBoxSection>
            )}
            {suggestions.help.length > 0 && (
              <ListBoxSection className={styles.side}>
                <Header className={styles.heading}>Guides and help</Header>
                {suggestions.help.map(({ label, href }) => (
                  <ListBoxItem key={href} id={href} textValue={label} className={styles.item}>
                    {label}
                  </ListBoxItem>
                ))}
              </ListBoxSection>
            )}
            {suggestions.products.length > 0 && (
              <ListBoxSection className={styles.products}>
                <Header className={styles.heading}>
                  {suggestions.closest ? 'Closest matches' : 'Products'}
                </Header>
                {suggestions.products.map((product) => (
                  <ListBoxItem
                    key={product.href}
                    id={product.href}
                    textValue={product.name}
                    className={`${styles.item} ${styles.product}`}
                  >
                    {product.image ? (
                      <Image
                        src={product.image}
                        alt=""
                        width={80}
                        height={80}
                        sizes="80px"
                        className={styles.photo}
                      />
                    ) : (
                      <span className={styles.photo} />
                    )}
                    <span className={styles.facts}>
                      <span className={styles.name}>{product.name}</span>
                      {product.detail && <span className={styles.muted}>{product.detail}</span>}
                      {product.price && <span>{product.price}</span>}
                      {product.stock && <span className={styles.stock}>{product.stock}</span>}
                    </span>
                  </ListBoxItem>
                ))}
              </ListBoxSection>
            )}
            {suggestions.total > 0 && (
              <ListBoxSection className={styles.footer}>
                <ListBoxItem
                  key={searchHref(found.query)}
                  id={searchHref(found.query)}
                  textValue={`See all ${suggestions.total} results`}
                  className={`${styles.item} ${styles.all}`}
                >
                  See all {suggestions.total} {suggestions.total === 1 ? 'result' : 'results'} for “
                  {found.query}” →
                </ListBoxItem>
              </ListBoxSection>
            )}
          </ListBox>
          <p className={styles.keys} aria-hidden="true">
            ↑ ↓ to move · Enter to search · Esc to close
          </p>
        </Popover>
      </ComboBox>
      {showing && <Scrim below={form} />}
    </form>
  );
}
