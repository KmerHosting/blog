'use client';

import { Checkmark, ChevronDown } from '@carbon/icons-react';
import { HeaderGlobalAction } from '@carbon/react';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useI18n } from '@/components/I18n';
import LanguageFlag from '@/components/LanguageFlag';
import { LOCALES, LOCALE_INFO, NATIVE_NAMES, isRtl, localeCookie, type Locale } from '@/lib/i18n';
import { blogPath } from '@/lib/site';
import { control } from '@/lib/tracking';

/** Keys that move between the rows of the language menu, by their name without the "Arrow" prefix. */
const STEPS: Record<string, number> = { Down: 1, Up: -1, Right: 1, Left: -1 };

const menuRows = (menu: HTMLElement | null) => Array.from(menu?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? []);

/** The address of this page in another language, when the page declares one (its hreflang alternates). */
function equivalentPage(code: Locale) {
  const link = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${code}"]`);
  if (!link?.href) return blogPath(code);
  try {
    return new URL(link.href, window.location.href).pathname;
  } catch {
    return blogPath(code);
  }
}

/** Remembers the reader's choice (the kh_locale cookie of every kmerhosting.com site) and opens the page in it. */
function switchLanguage(code: Locale) {
  document.cookie = localeCookie(code);
  window.location.assign(equivalentPage(code));
}

/**
 * The language selector of kmerhosting.com, in the header (the current flag) or in the footer (flag,
 * name and chevron, opening upwards). It lists the 26 languages of the site: those the blog is not
 * online in yet are shown as coming soon and can't be chosen.
 */
export default function LanguageMenu({ live, variant = 'header' }: { live: Locale[]; variant?: 'header' | 'footer' }) {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const online = new Set<Locale>(live);
  // Online languages first, in the site's order, then the others.
  const languages = [...LOCALES.filter((code) => online.has(code)), ...LOCALES.filter((code) => !online.has(code))];

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    // The current language takes the focus, so the keys start from it.
    const rows = menuRows(menuRef.current);
    (rows.find((row) => row.getAttribute('aria-checked') === 'true') ?? rows[0])?.focus();
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) close(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open, close]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === 'Tab') {
      close(false);
      return;
    }
    const rows = menuRows(menuRef.current);
    const index = rows.indexOf(document.activeElement as HTMLButtonElement);
    const name = event.key.replace(/^Arrow/, '');
    let next = -1;
    if (name in STEPS) {
      // Left and right follow the reading direction of the page.
      const sideways = name === 'Left' || name === 'Right';
      const step = sideways && document.documentElement.dir === 'rtl' ? -STEPS[name] : STEPS[name];
      next = (index + step + rows.length) % rows.length;
    } else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = rows.length - 1;
    if (next < 0) return;
    event.preventDefault();
    rows[next]?.focus();
  };

  const choose = (code: Locale) => {
    if (!online.has(code)) return;
    if (code === locale) {
      close(true);
      return;
    }
    setOpen(false);
    switchLanguage(code);
  };

  const label = `${t.language}: ${NATIVE_NAMES[locale]}`;
  const trigger = variant === 'header' ? (
    <HeaderGlobalAction
      ref={triggerRef}
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? menuId : undefined}
      isActive={open}
      {...control('language.open', 'header')}
      tooltipAlignment="end"
      className="np-langmenu__trigger"
      onClick={() => setOpen((value) => !value)}
    >
      <LanguageFlag locale={locale} />
    </HeaderGlobalAction>
  ) : (
    <button
      ref={triggerRef}
      type="button"
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? menuId : undefined}
      {...control('language.open', 'footer')}
      className="np-langselect"
      onClick={() => setOpen((value) => !value)}
    >
      <LanguageFlag locale={locale} />
      <span className="np-langselect__name" lang={locale}>{NATIVE_NAMES[locale]}</span>
      <ChevronDown size={16} className="np-langselect__chevron" aria-hidden="true" />
    </button>
  );

  return (
    <div className={`np-langmenu np-langmenu--${variant}`}>
      {trigger}
      {open ? (
        <div ref={menuRef} id={menuId} role="menu" aria-label={t.languages} className="np-langmenu__menu" onKeyDown={onKeyDown}>
          {languages.map((code) => {
            const current = code === locale;
            const available = online.has(code);
            const english = LOCALE_INFO[code].label;
            return (
              <button
                key={code}
                type="button"
                role="menuitemradio"
                aria-checked={current}
                aria-disabled={available ? undefined : true}
                tabIndex={-1}
                {...control('language.choose', 'menu')}
                className="np-langmenu__item"
                onClick={() => choose(code)}
              >
                <LanguageFlag locale={code} />
                <span className="np-langmenu__names">
                  <span className="np-langmenu__native" lang={code} dir={isRtl(code) ? 'rtl' : 'ltr'}>{NATIVE_NAMES[code]}</span>
                  {available
                    ? english !== NATIVE_NAMES[code] ? <span className="np-langmenu__english" lang="en" dir="ltr">{english}</span> : null
                    : <span className="np-langmenu__english">{t.soon}</span>}
                </span>
                {current ? <Checkmark size={16} className="np-langmenu__check" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
