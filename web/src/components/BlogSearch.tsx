'use client';

import { Close, Search as SearchIcon } from '@carbon/icons-react';
import { Button, HeaderGlobalAction, IconButton } from '@carbon/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useI18n } from '@/components/I18n';
import { isRtl, NATIVE_NAMES, SOURCE, type Locale } from '@/lib/i18n';
import { localizeUrl } from '@/lib/links';
import { format } from '@/lib/messages';
import type { Engine, Piece } from '@/lib/search';
import { ORIGIN } from '@/lib/site';
import '@/styles/search.css';

type Loaded = { engine: Engine; lib: typeof import('@/lib/search'); at: number };

/** Kept while the reader moves from page to page. After a minute, the next opening asks for news. */
const loaded = new Map<Locale, Loaded>();
const FRESH = 60_000;

/** The search itself and the articles of one language: only when the search opens. */
async function load(locale: Locale): Promise<Loaded> {
  const kept = loaded.get(locale);
  const [lib, response] = await Promise.all([
    import('@/lib/search'),
    fetch(`/blog/search-index/${locale}`, { credentials: 'omit', signal: AbortSignal.timeout(20_000) }),
  ]);
  if (!response.ok) throw new Error(`Search: ${response.status}`);
  const index = (await response.json()) as Engine['index'];
  const engine = kept?.engine.index.version === index.version ? kept.engine : lib.prepare(index);
  const next = { engine, lib, at: Date.now() };
  loaded.set(locale, next);
  return next;
}

/**
 * The three events of the search, for /visits.js, which listens only once the reader has allowed
 * audience measurement. Never what was typed, nor the article chosen. The controls of the search
 * are not counted otherwise (data-kh-notrack).
 */
function tell(event: 'search_open' | 'search_empty' | 'search_select', bucket?: '1' | '2to3' | '4to10' | 'gt10') {
  document.dispatchEvent(new CustomEvent('kh:search', { detail: bucket ? { event, bucket } : { event } }));
}
const bucketOf = (place: number) => (place === 1 ? '1' : place <= 3 ? '2to3' : place <= 10 ? '4to10' : 'gt10');
/** A question is finished when the reader has stopped typing for this long. */
const FINISHED = 1200;

const SECTION = { n: 'news', g: 'guides', s: 'stories' } as const;

const Pieces = ({ pieces }: { pieces: Piece[] }) => pieces.map((piece, index) => (piece.hit ? <mark key={index}>{piece.text}</mark> : piece.text));

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"], [role="combobox"]') !== null);

/** The button of the header, its shortcuts (Ctrl or Cmd and K, and /) and the window it opens. */
export default function BlogSearch() {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const show = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // In the same gesture, so that a phone shows its keyboard.
    dialog.querySelector('input')?.focus();
    setOpen(true);
    tell('search_open');
  }, []);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.altKey || event.shiftKey && event.key !== '/') return;
      // Russian, Arabic... keyboards: the K key writes another letter.
      const k = event.key.toLowerCase() === 'k' || (event.code === 'KeyK' && !/^[a-z]$/i.test(event.key));
      const shortcut = event.ctrlKey || event.metaKey ? k : event.key === '/' && !typing(event.target);
      if (!shortcut) return;
      if (dialogRef.current?.open) {
        if (k) event.preventDefault();
        return;
      }
      // Another window is open (privacy choices).
      if (document.querySelector('dialog[open], [aria-modal="true"]')) return;
      event.preventDefault();
      show();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [show]);

  return (
    <>
      <HeaderGlobalAction aria-label={t.searchOpen} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K /" tooltipAlignment="end" onClick={show} data-kh-notrack>
        <SearchIcon size={20} />
      </HeaderGlobalAction>
      <SearchWindow dialogRef={dialogRef} open={open} onClosed={() => setOpen(false)} />
    </>
  );
}

function SearchWindow({ dialogRef, open, onClosed }: { dialogRef: React.RefObject<HTMLDialogElement | null>; open: boolean; onClosed: () => void }) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const composing = useRef(false);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Locale>(locale);
  const [source, setSource] = useState<{ scope: Locale; loaded?: Loaded; failed?: boolean }>({ scope: locale });
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState(0);

  const close = useCallback(() => dialogRef.current?.close(), [dialogRef]);

  // Another page, by a result or by the Back button of the browser.
  useEffect(() => { close(); }, [pathname, close]);

  useEffect(() => {
    if (!open) return;
    let current = true;
    const kept = loaded.get(scope);
    (kept && Date.now() - kept.at < FRESH ? Promise.resolve(kept) : load(scope))
      .then((next) => { if (current) setSource({ scope, loaded: next }); })
      .catch(() => { if (current) setSource({ scope, loaded: kept, failed: !kept }); });
    return () => { current = false; };
  }, [open, scope, attempt]);

  // On a phone, the keyboard covers the page without making it smaller: the window keeps to what is left.
  useEffect(() => {
    const view = window.visualViewport;
    if (!open || !view) return;
    const fit = () => dialogRef.current?.style.setProperty('--np-search-view', `${Math.round(view.height)}px`);
    fit();
    view.addEventListener('resize', fit);
    return () => view.removeEventListener('resize', fit);
  }, [open, dialogRef]);

  const asked = useDeferredValue(query);
  const ready = source.scope === scope ? source.loaded : undefined;
  const found = useMemo(() => (ready && ready.lib.canSearch(asked) ? ready.lib.search(ready.engine, asked) : null), [ready, asked]);
  const results = found?.results ?? [];
  const selected = Math.min(active, results.length - 1);
  const empty = found?.total === 0;
  const failed = source.scope === scope && source.failed === true;

  useEffect(() => {
    if (!open || !empty) return;
    const timer = setTimeout(() => { if (!composing.current) tell('search_empty'); }, FINISHED);
    return () => clearTimeout(timer);
  }, [open, empty, asked, scope]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [selected, found]);

  const look = (text: string) => {
    setQuery(text);
    setActive(0);
  };
  const retry = () => {
    setSource({ scope });
    setAttempt((count) => count + 1);
    inputRef.current?.focus();
  };
  const searchIn = (next: Locale) => {
    setScope(next);
    setActive(0);
    inputRef.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // These keys belong to the keyboard that is composing a word (Chinese, Japanese, Korean...).
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length) setActive((selected + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      // The list may still show the results of the previous letter.
      if (asked === query) listRef.current?.querySelector<HTMLAnchorElement>('[aria-selected="true"]')?.click();
    }
  };

  const choose = (event: MouseEvent, place: number) => {
    tell('search_select', bucketOf(place));
    if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) close();
  };

  const english = scope === SOURCE && locale !== SOURCE;
  const status = failed ? t.searchError : !ready ? t.loading : !found ? '' : empty ? t.searchNone : format(t.searchCount, { n: found.total });

  return (
    // A click on the dimmed page closes the window; Escape and the button do it from the keyboard.
    <dialog
      ref={dialogRef}
      className="np-search"
      aria-labelledby={`${id}-title`}
      data-kh-notrack
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      onCancel={(event) => { if (composing.current) event.preventDefault(); }}
      onClose={() => {
        onClosed();
        setQuery('');
        setActive(0);
        setScope(locale);
        if (failed) setSource({ scope: locale });
      }}
    >
      <div className="np-search__box">
        <h2 id={`${id}-title`} className="np-hidden">{t.searchOpen}</h2>
        <div className="np-search__bar">
          <SearchIcon size={20} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="go"
            role="combobox"
            aria-label={t.searchOpen}
            aria-expanded={results.length > 0}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={results.length ? `${id}-${selected}` : undefined}
            placeholder={t.searchPlaceholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={200}
            value={query}
            onChange={(event) => look(event.target.value)}
            onKeyDown={onKeyDown}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; }}
            data-kh-notrack
          />
          <IconButton kind="ghost" size="md" label={t.close} align="bottom-end" onClick={close} data-kh-notrack>
            <Close size={20} />
          </IconButton>
        </div>
        <p className="np-search__status" role="status">{status}</p>
        {failed ? <div className="np-search__actions"><Button kind="tertiary" size="md" onClick={retry} data-kh-notrack>{t.tryAgain}</Button></div> : null}
        {locale !== SOURCE && empty && !english ? <div className="np-search__actions"><Button kind="tertiary" size="md" onClick={() => searchIn(SOURCE)} data-kh-notrack>{t.searchEnglish}</Button></div> : null}
        {english ? <div className="np-search__actions"><Button kind="tertiary" size="md" onClick={() => searchIn(locale)} data-kh-notrack>{NATIVE_NAMES[locale]}</Button></div> : null}
        {ready && !found ? <p className="np-search__hint">{t.searchHint}</p> : null}
        <div ref={listRef} id={`${id}-list`} role="listbox" aria-label={t.searchResults} className="np-search__list" lang={scope} dir={isRtl(scope) ? 'rtl' : 'ltr'} hidden={!results.length}>
          {results.map(({ doc, url, title, heading, excerpt }, index) => (
            <Link
              key={doc.u}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === selected}
              tabIndex={-1}
              prefetch={false}
              href={url}
              className="np-search__result"
              onClick={(event) => choose(event, index + 1)}
              onPointerMove={() => { if (index !== selected) setActive(index); }}
              data-kh-notrack
            >
              <span className="np-search__title"><Pieces pieces={title} /></span>
              {heading ? <span className="np-search__heading"><Pieces pieces={heading} /></span> : null}
              <span className="np-search__excerpt"><Pieces pieces={excerpt} /></span>
              <span className="np-search__about" lang={locale} dir={isRtl(locale) ? 'rtl' : 'ltr'}>
                {doc.s ? t[SECTION[doc.s]] : t.blogPages} · <span lang={scope}>{NATIVE_NAMES[scope]}</span>
              </span>
            </Link>
          ))}
        </div>
        <div className="np-search__foot">
          <a href={localizeUrl(`${ORIGIN}/docs`, locale, [])} data-kh-notrack>{t.searchDocs}</a>
        </div>
      </div>
    </dialog>
  );
}
