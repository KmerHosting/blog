/* eslint-disable @next/next/no-img-element */
'use client';

import { Asleep, Launch, Light } from '@carbon/icons-react';
import {
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenuItem,
  HeaderName,
  HeaderNavigation,
  SkipToContent,
} from '@carbon/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCarbonTheme } from '@/components/CarbonExperience';
import { useI18n } from '@/components/I18n';
import LanguageMenu from '@/components/LanguageMenu';
import type { Locale } from '@/lib/i18n';
import { at, blogPath, mainSite } from '@/lib/site';

const LINKS = [
  { key: 'news', href: '/news' },
  { key: 'guides', href: '/guides' },
  { key: 'stories', href: '/stories' },
] as const;

/** The header of every page of the blog: Carbon's UI shell, as on kmerhosting.com. No menu button: the
 *  sections are always in view, on a second line on phones. About is in the footer. */
export default function SiteHeader({ languages }: { languages: Locale[] }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useCarbonTheme();
  const { locale, t } = useI18n();

  return (
    <Header aria-label="KmerHosting Blog" className="site-header np-header">
      <SkipToContent href="#main-content" />
      <HeaderName as={Link} prefetch={false} href={blogPath(locale)} prefix="" aria-label={t.firstPage} className="np-brand">
        <img className="np-brand__logo kh-dark-only" src={at('/brand/logo-white-transparent.png')} alt="" width="36" height="36" />
        <img className="np-brand__logo kh-light-only" src={at('/brand/logo-blue-transparent.png')} alt="" width="36" height="36" />
      </HeaderName>
      <HeaderNavigation aria-label={t.blogNav}>
        {LINKS.map(({ key, href }) => {
          const target = blogPath(locale, href);
          const current = pathname === target || pathname.startsWith(`${target}/`);
          return (
            <HeaderMenuItem key={href} as={Link} prefetch={false} href={target} aria-current={current ? 'page' : undefined}>
              {t[key]}
            </HeaderMenuItem>
          );
        })}
      </HeaderNavigation>
      <HeaderGlobalBar>
        <LanguageMenu live={languages} />
        <HeaderGlobalAction aria-label={theme === 'g100' ? t.lightTheme : t.darkTheme} tooltipAlignment="end" onClick={toggleTheme}>
          <Light size={20} className="kh-dark-only" />
          <Asleep size={20} className="kh-light-only" />
        </HeaderGlobalAction>
        <a href={mainSite(locale, '/')} className="np-header__visit" aria-label={t.visit} title={t.visit} target="_blank" rel="noopener"><Launch size={20} aria-hidden="true" /></a>
      </HeaderGlobalBar>
      <div className="kh-scroll-progress" aria-hidden="true" />
    </Header>
  );
}
