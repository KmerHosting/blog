'use client';

import {
  Header,
  HeaderContainer,
  HeaderMenuButton,
  HeaderMenuItem,
  HeaderName,
  HeaderNavigation,
  SideNav,
  SideNavItems,
  SideNavLink,
  SkipToContent,
} from '@carbon/react';
import { usePathname } from 'next/navigation';

const navigation = [
  { label: 'Home', href: '/' },
  { label: 'Guides', href: '/guides' },
  { label: 'News', href: '/news' },
  { label: 'About', href: '/about' },
] as const;

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteHeader() {
  const pathname = usePathname();

  return (
    <HeaderContainer
      render={({ isSideNavExpanded, onClickSideNavExpand }) => (
        <>
          <Header aria-label="KmerHosting Blog">
            <SkipToContent href="#main-content" />
            <HeaderMenuButton
              aria-label={isSideNavExpanded ? 'Close navigation' : 'Open navigation'}
              aria-expanded={isSideNavExpanded}
              isActive={isSideNavExpanded}
              onClick={onClickSideNavExpand}
            />
            <HeaderName href="/" prefix="KmerHosting">Blog</HeaderName>
            <HeaderNavigation aria-label="KmerHosting Blog primary navigation">
              {navigation.map((item) => (
                <HeaderMenuItem
                  key={item.href}
                  href={item.href}
                  isActive={isActive(pathname, item.href)}
                >
                  {item.label}
                </HeaderMenuItem>
              ))}
            </HeaderNavigation>
          </Header>
          <SideNav
            aria-label="KmerHosting Blog mobile navigation"
            expanded={isSideNavExpanded}
            isChildOfHeader
            isPersistent={false}
            onOverlayClick={onClickSideNavExpand}
          >
            <SideNavItems>
              {navigation.map((item) => (
                <SideNavLink
                  key={item.href}
                  href={item.href}
                  isActive={isActive(pathname, item.href)}
                  onClick={onClickSideNavExpand}
                >
                  {item.label}
                </SideNavLink>
              ))}
            </SideNavItems>
          </SideNav>
        </>
      )}
    />
  );
}
