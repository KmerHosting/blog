'use client';

import { useEffect, useRef, useState } from 'react';
import { IconButton } from '@carbon/react';
import { Close } from '@carbon/icons-react';
import { useI18n } from '@/components/I18n';
import LanguageFlag from '@/components/LanguageFlag';
import { isRtl, LOCALE_COOKIE, localeCookie, NATIVE_NAMES, type Locale } from '@/lib/i18n';
import { LANGUAGE_HINT_COOKIE, languageHintCookie, languageSuggestionIntro, suggestedLocales } from '@/lib/language-suggestion';
import { control } from '@/lib/tracking';
import '@/styles/language-suggestion.css';

type Option = { code: Locale; href: string };

const hasCookie = (name: string) => document.cookie.split(';').some((part) => part.trim().startsWith(`${name}=`));

/**
 * The same page in each suggested language, from the page's hreflang links: pages list only the
 * languages they are published in, so a missing link means no option.
 */
function pageOptions(codes: Locale[]): Option[] {
  const options: Option[] = [];
  for (const code of codes) {
    const link = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${CSS.escape(code)}"]`);
    const href = link?.getAttribute('href');
    if (!href) continue;
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) continue;
    options.push({ code, href: `${url.pathname}${url.search}` });
  }
  return options;
}

/** Chose a language or closed the card: no card any more, here or on kmerhosting.com (6 months). */
function rememberChoice(code?: Locale) {
  document.cookie = languageHintCookie();
  if (code) document.cookie = localeCookie(code);
}

const sameOptions = (a: Option[], b: Option[]) => a.length === b.length && a.every((option, index) => option.code === b[index].code && option.href === b[index].href);

/**
 * Small card at the bottom start corner offering the languages of the visitor's country, as on
 * kmerhosting.com (components/language-suggestion.tsx there, printed by its server). Blog pages are
 * static, so the card asks /blog/visitor for the country once the page has loaded. Same cookies as
 * the main site, on .kmerhosting.com: a visitor who chose a language or closed the card there does
 * not see it here, and the other way round.
 */
export default function LanguageSuggestion({ languages }: { languages: Locale[] }) {
  const { locale, t } = useI18n();
  const [options, setOptions] = useState<Option[]>([]);
  const [attention, setAttention] = useState(false);
  const dismissed = useRef(false);
  const shown = options.length > 0;
  const languageKey = languages.join(',');

  useEffect(() => {
    // The main site's server prints no card once the visitor chose a language (kh_locale) or
    // closed the card or picked one of its options (kh_lang_hint).
    if (dismissed.current || languages.length < 2 || hasCookie(LANGUAGE_HINT_COOKIE) || hasCookie(LOCALE_COOKIE)) return;
    let active = true;
    let observer: MutationObserver | undefined;
    const controller = new AbortController();
    fetch('/blog/visitor', { cache: 'no-store', signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { country?: string | null } | null) => {
        if (!active) return;
        const codes = suggestedLocales(data?.country, locale, languages);
        if (codes.length === 0) return;
        const update = () => {
          if (dismissed.current) return;
          const next = pageOptions(codes);
          setOptions((current) => (sameOptions(current, next) ? current : next));
        };
        update();
        // Moving to another page of the blog changes its hreflang links: follow them.
        observer = new MutationObserver(update);
        observer.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'hreflang'] });
      })
      .catch(() => undefined);
    return () => {
      active = false;
      controller.abort();
      observer?.disconnect();
    };
    // languageKey stands for languages (a new array on each render of the shell).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, languageKey]);

  // Pulse the card border and glow for 5 seconds (5 cycles of 1 s, see language-suggestion.css)
  // when it appears, then leave it still. Hover, focus or click stops it. No pulse with reduced motion.
  useEffect(() => {
    if (!shown || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frame = requestAnimationFrame(() => setAttention(true));
    return () => cancelAnimationFrame(frame);
  }, [shown]);

  if (!shown) return null;

  const stopAttention = () => setAttention(false);
  const close = () => {
    rememberChoice();
    dismissed.current = true;
    setAttention(false);
    setOptions([]);
  };
  const intro = languageSuggestionIntro(locale);

  return (
    <aside
      className={`language-suggestion${attention ? ' language-suggestion--attention' : ''}`}
      aria-label={intro}
      onAnimationEnd={stopAttention}
      onPointerEnter={stopAttention}
      onFocus={stopAttention}
      onPointerDown={stopAttention}
    >
      <p className="language-suggestion__intro">{intro}</p>
      <ul className="language-suggestion__list">
        {options.map((option) => (
          <li key={option.code}>
            <a
              className="language-suggestion__option"
              href={option.href}
              hrefLang={option.code}
              lang={option.code}
              dir={isRtl(option.code) ? 'rtl' : 'ltr'}
              onClick={() => rememberChoice(option.code)}
              {...control('language.suggested', 'banner')}
            >
              <LanguageFlag locale={option.code} />
              <span>{NATIVE_NAMES[option.code]}</span>
            </a>
          </li>
        ))}
      </ul>
      <IconButton wrapperClasses="language-suggestion__close" size="sm" kind="ghost" label={t.close} align="top-end" onClick={close} {...control('language.dismiss', 'banner')}>
        <Close size={16} />
      </IconButton>
    </aside>
  );
}
