/* eslint-disable @next/next/no-img-element */
'use client';

import {
  Application,
  Asleep,
  Book,
  Currency,
  DataBase,
  Document,
  Email,
  Events,
  Home,
  Light,
  Partnership,
  ServerProxy,
  Terminal,
  Bullhorn,
  Wikis,
} from '@carbon/icons-react';
import {
  Button,
  Header,
  HeaderContainer,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenuButton,
  HeaderMenuItem,
  HeaderName,
  HeaderNavigation,
  SideNav,
  SideNavItems,
  SkipToContent,
} from '@carbon/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { at } from '@/lib/site';
import { useCarbonTheme } from '@/components/CarbonExperience';

const site = (path: string) => `https://kmerhosting.com${path}`;

// Same links, in the same order, as the header of kmerhosting.com.
const siteLinks = [
  { label: 'VPS', href: site('/vps-hosting'), icon: ServerProxy },
  { label: 'Dedicated Servers', href: site('/services/bare-metal-server'), icon: Terminal },
  { label: 'Shared Hosting', href: site('/shared-hosting'), icon: Application },
  { label: 'Reseller Hosting', href: site('/reseller-hosting'), icon: Partnership },
  { label: 'Database Hosting', href: site('/services/database-hosting'), icon: DataBase },
  { label: 'Domains', href: site('/domain-registration'), icon: Wikis },
  { label: 'Email', href: site('/email-hosting'), icon: Email },
  { label: 'Pricing', href: site('/pricing'), icon: Currency },
  { label: 'Docs', href: site('/docs'), icon: Document },
] as const;

const blogLinks = [
  { label: 'Blog', href: '/', icon: Home },
  { label: 'Guides', href: '/guides', icon: Book },
  { label: 'News', href: '/news', icon: Bullhorn },
  { label: 'About', href: '/about', icon: Events },
] as const;

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function MobileMenu({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <li className="mobile-menu">
      <p className="mobile-menu__title" id="mobile-menu-blog">Blog</p>
      <ul className="mobile-menu__grid" aria-labelledby="mobile-menu-blog">
        {blogLinks.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <Link className="mobile-menu__tile" href={href} aria-current={isActive(pathname, href) ? 'page' : undefined} onClick={onNavigate}>
              <Icon size={32} className="mobile-menu__icon" aria-hidden="true" />
              <span className="mobile-menu__label">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mobile-menu__title" id="mobile-menu-site">KmerHosting</p>
      <ul className="mobile-menu__grid" aria-labelledby="mobile-menu-site">
        {siteLinks.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <a className="mobile-menu__tile" href={href} onClick={onNavigate}>
              <Icon size={32} className="mobile-menu__icon" aria-hidden="true" />
              <span className="mobile-menu__label">{label}</span>
            </a>
          </li>
        ))}
      </ul>
    </li>
  );
}

// On desktop, when the links do not fit next to the logo and the actions, the header switches to
// the menu button and the side menu instead of letting the sign-in button slide out.
function useHeaderFold() {
  const [fold, setFold] = useState(false);
  useEffect(() => {
    const check = () => {
      const header = document.querySelector<HTMLElement>('.site-header');
      const list = header?.querySelector<HTMLElement>('.cds--header__menu-bar');
      const brand = header?.querySelector<HTMLElement>('.site-header__brand');
      const bar = header?.querySelector<HTMLElement>('.cds--header__global');
      if (!list || !brand || !bar || window.innerWidth < 1056) {
        setFold(false);
        return;
      }
      const room = bar.getBoundingClientRect().left - brand.getBoundingClientRect().right - 32;
      const linksWidth = [...list.children].reduce((sum, item) => sum + item.getBoundingClientRect().width, 0);
      setFold(linksWidth > room);
    };
    const observer = new ResizeObserver(check);
    observer.observe(document.documentElement);
    void document.fonts?.ready.then(check);
    return () => observer.disconnect();
  }, []);
  return fold;
}

export default function SiteHeader() {
  const pathname = usePathname();
  const fold = useHeaderFold();
  const { theme, toggleTheme } = useCarbonTheme();

  return (
    <>
      <HeaderContainer
        render={({ isSideNavExpanded, onClickSideNavExpand }) => {
          const closeSideNav = () => { if (isSideNavExpanded) onClickSideNavExpand(); };
          return (
            <Header aria-label="KmerHosting" className={fold ? 'site-header site-header--fold' : 'site-header'}>
              <SkipToContent href="#main-content" />
              <HeaderMenuButton
                aria-label={isSideNavExpanded ? 'Close navigation' : 'Open navigation'}
                aria-expanded={isSideNavExpanded}
                isActive={isSideNavExpanded}
                onClick={onClickSideNavExpand}
              />
              <HeaderName href={site('/')} prefix="" className="site-header__brand" aria-label="KmerHosting home">
                <img className="site-header__brand-image kh-dark-only" src={at('/brand/logo-white-transparent.png')} alt="" width="32" height="32" />
                <img className="site-header__brand-image kh-light-only" src={at('/brand/logo-blue-transparent.png')} alt="" width="32" height="32" />
              </HeaderName>
              <HeaderNavigation aria-label="KmerHosting primary navigation">
                {siteLinks.map(({ label, href }) => <HeaderMenuItem key={href} href={href}>{label}</HeaderMenuItem>)}
              </HeaderNavigation>
              <HeaderGlobalBar>
                <HeaderGlobalAction
                  aria-label={theme === 'g100' ? 'Use light theme' : 'Use dark theme'}
                  tooltipAlignment="end"
                  onClick={toggleTheme}
                >
                  <Light size={20} className="kh-dark-only" />
                  <Asleep size={20} className="kh-light-only" />
                </HeaderGlobalAction>
                <div className="site-header__account-state">
                  <Button className="site-header__dash-button" href="https://dash.kmerhosting.com/login" size="sm">Sign in</Button>
                </div>
              </HeaderGlobalBar>
              <SideNav
                aria-label="KmerHosting mobile navigation"
                expanded={isSideNavExpanded}
                isPersistent={false}
                onOverlayClick={closeSideNav}
                onSideNavBlur={closeSideNav}
              >
                <SideNavItems>
                  <MobileMenu pathname={pathname} onNavigate={closeSideNav} />
                </SideNavItems>
              </SideNav>
            </Header>
          );
        }}
      />
      <div className="kh-scroll-progress" aria-hidden="true" />
      <nav className="blog-nav" aria-label="Blog">
        <ul className="blog-nav__list">
          {blogLinks.map(({ label, href }) => (
            <li key={href}>
              <Link className="blog-nav__link" href={href} aria-current={isActive(pathname, href) ? 'page' : undefined}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
