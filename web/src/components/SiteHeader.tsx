/* eslint-disable @next/next/no-img-element */
'use client';

import { Asleep, Checkmark, Light } from '@carbon/icons-react';
import {
  Button,
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenuButton,
  HeaderMenuItem,
  HeaderName,
  HeaderNavigation,
  HeaderSideNavItems,
  SideNav,
  SideNavItems,
  SkipToContent,
} from '@carbon/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react';
import { useCarbonTheme } from '@/components/CarbonExperience';
import { useI18n } from '@/components/I18n';
import LanguageFlag from '@/components/LanguageFlag';
import { LOCALE_INFO, NATIVE_NAMES, isRtl, localeCookie, type Locale } from '@/lib/i18n';
import { at, blogPath, mainSite } from '@/lib/site';

const LINKS = [
  { key: 'news', href: '/news' },
  { key: 'guides', href: '/guides' },
  { key: 'stories', href: '/stories' },
  { key: 'about', href: '/about' },
] as const;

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

/** The language menu of kmerhosting.com: the current flag, opening the languages the blog is online in. */
function LanguageMenu({ languages }: { languages: Locale[] }) {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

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
    if (code === locale) {
      close(true);
      return;
    }
    setOpen(false);
    switchLanguage(code);
  };

  return (
    <div className="np-langmenu">
      <HeaderGlobalAction
        ref={triggerRef}
        aria-label={`${t.language}: ${NATIVE_NAMES[locale]}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        isActive={open}
        tooltipAlignment="end"
        className="np-langmenu__trigger"
        onClick={() => setOpen((value) => !value)}
      >
        <LanguageFlag locale={locale} />
      </HeaderGlobalAction>
      {open ? (
        <div ref={menuRef} id={menuId} role="menu" aria-label={t.languages} className="np-langmenu__menu" onKeyDown={onKeyDown}>
          {languages.map((code) => {
            const current = code === locale;
            const english = LOCALE_INFO[code].label;
            return (
              <button key={code} type="button" role="menuitemradio" aria-checked={current} tabIndex={-1} className="np-langmenu__item" onClick={() => choose(code)}>
                <LanguageFlag locale={code} />
                <span className="np-langmenu__names">
                  <span className="np-langmenu__native" lang={code} dir={isRtl(code) ? 'rtl' : 'ltr'}>{NATIVE_NAMES[code]}</span>
                  {english !== NATIVE_NAMES[code] ? <span className="np-langmenu__english" lang="en" dir="ltr">{english}</span> : null}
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

/** The header of every page of the blog: Carbon's UI shell, as on kmerhosting.com. */
export default function SiteHeader({ languages }: { languages: Locale[] }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useCarbonTheme();
  const { locale, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  // Carbon reports a blur or Escape in the side menu. A blur towards the menu button is left to the
  // button's own click, which closes the menu (closing here too would open it again at once).
  const onSideNavToggle = (event: SyntheticEvent | boolean, value?: boolean) => {
    if (value || typeof event === 'boolean') return;
    const next = 'relatedTarget' in event ? event.relatedTarget : null;
    if (next instanceof Element && next.closest('.cds--header__menu-toggle')) return;
    setMenuOpen(false);
    if ('key' in event) document.querySelector<HTMLButtonElement>('.np-header .cds--header__menu-toggle')?.focus();
  };

  const links = (onClick?: () => void) => LINKS.map(({ key, href }) => {
    const target = blogPath(locale, href);
    const current = pathname === target || pathname.startsWith(`${target}/`);
    return (
      <HeaderMenuItem key={href} as={Link} prefetch={false} href={target} aria-current={current ? 'page' : undefined} onClick={onClick}>
        {t[key]}
      </HeaderMenuItem>
    );
  });

  return (
    <Header aria-label="KmerHosting Blog" className="site-header np-header">
      <SkipToContent href="#main-content" />
      <HeaderMenuButton
        aria-label={menuOpen ? t.closeMenu : t.openMenu}
        isActive={menuOpen}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((value) => !value)}
      />
      <HeaderName as={Link} prefetch={false} href={blogPath(locale)} prefix="" aria-label={t.firstPage} className="np-brand">
        <img className="np-brand__logo kh-dark-only" src={at('/brand/logo-white-transparent.png')} alt="" width="32" height="32" />
        <img className="np-brand__logo kh-light-only" src={at('/brand/logo-blue-transparent.png')} alt="" width="32" height="32" />
        <span className="np-brand__name">KmerHosting</span>
        <span className="np-brand__blog">Blog</span>
      </HeaderName>
      <HeaderNavigation aria-label={t.blogNav}>{links()}</HeaderNavigation>
      <HeaderGlobalBar>
        {languages.length > 1 ? <LanguageMenu languages={languages} /> : null}
        <HeaderGlobalAction aria-label={theme === 'g100' ? t.lightTheme : t.darkTheme} tooltipAlignment="end" onClick={toggleTheme}>
          <Light size={20} className="kh-dark-only" />
          <Asleep size={20} className="kh-light-only" />
        </HeaderGlobalAction>
        <Button href={mainSite(locale, '/')} size="sm" className="np-header__visit">{t.visit}</Button>
      </HeaderGlobalBar>
      <SideNav aria-label={t.blogNav} expanded={menuOpen} isPersistent={false} onToggle={onSideNavToggle} onOverlayClick={closeMenu}>
        <SideNavItems>
          <HeaderSideNavItems>
            {links(closeMenu)}
            <HeaderMenuItem href={mainSite(locale, '/')}>{t.visit}</HeaderMenuItem>
          </HeaderSideNavItems>
        </SideNavItems>
      </SideNav>
      <div className="kh-scroll-progress" aria-hidden="true" />
    </Header>
  );
}
