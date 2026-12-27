/* eslint-disable @next/next/no-img-element */
'use client';

import { Asleep, Light } from '@carbon/icons-react';
import { Button, SkipToContent } from '@carbon/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCarbonTheme } from '@/components/CarbonExperience';
import { useI18n } from '@/components/I18n';
import type { Locale } from '@/lib/i18n';
import { at, blogPath, mainSite } from '@/lib/site';

const LINKS = [
  { key: 'news', href: '/news' },
  { key: 'guides', href: '/guides' },
  { key: 'stories', href: '/stories' },
  { key: 'about', href: '/about' },
] as const;

/** The blog has its own short header: its name, its four pages, the theme and a way back to the main site. */
export default function SiteHeader({ languages }: { languages: Locale[] }) {
  void languages;
  const pathname = usePathname();
  const { theme, toggleTheme } = useCarbonTheme();
  const { locale, t } = useI18n();
  return (
    <header className="np-header">
      <SkipToContent href="#main-content" />
      <div className="np-header__inner">
        <Link prefetch={false} href={blogPath(locale)} className="np-header__brand" aria-label={t.firstPage}>
          <img className="kh-dark-only" src={at('/brand/logo-white-transparent.png')} alt="" width="32" height="32" />
          <img className="kh-light-only" src={at('/brand/logo-blue-transparent.png')} alt="" width="32" height="32" />
        </Link>
        <nav className="np-header__nav" aria-label={t.blogNav}>
          <ul>
            {LINKS.map(({ key, href }) => (
              <li key={href}><Link prefetch={false} href={blogPath(locale, href)} aria-current={pathname === blogPath(locale, href) ? 'page' : undefined}>{t[key]}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="np-header__actions">
          <button type="button" className="np-header__theme" onClick={toggleTheme} aria-label={theme === 'g100' ? t.lightTheme : t.darkTheme}>
            <Light size={20} className="kh-dark-only" />
            <Asleep size={20} className="kh-light-only" />
          </button>
          <Button href={mainSite(locale, '/')} size="sm">{t.visit}</Button>
        </div>
      </div>
      <div className="kh-scroll-progress" aria-hidden="true" />
    </header>
  );
}
