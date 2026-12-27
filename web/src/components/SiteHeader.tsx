/* eslint-disable @next/next/no-img-element */
'use client';

import { Asleep, Light } from '@carbon/icons-react';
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
import { useState, type SyntheticEvent } from 'react';
import { useCarbonTheme } from '@/components/CarbonExperience';
import { useI18n } from '@/components/I18n';
import LanguageMenu from '@/components/LanguageMenu';
import type { Locale } from '@/lib/i18n';
import { at, blogPath, mainSite } from '@/lib/site';

const LINKS = [
  { key: 'news', href: '/news' },
  { key: 'guides', href: '/guides' },
  { key: 'stories', href: '/stories' },
  { key: 'about', href: '/about' },
] as const;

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
      </HeaderName>
      <HeaderNavigation aria-label={t.blogNav}>{links()}</HeaderNavigation>
      <HeaderGlobalBar>
        <LanguageMenu live={languages} />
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
