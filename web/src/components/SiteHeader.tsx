/* eslint-disable @next/next/no-img-element */
'use client';

import { Asleep, Light } from '@carbon/icons-react';
import { Button, SkipToContent } from '@carbon/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCarbonTheme } from '@/components/CarbonExperience';
import { at } from '@/lib/site';

const LINKS = [
  { label: 'News', href: '/news' },
  { label: 'Guides', href: '/guides' },
  { label: 'Stories', href: '/stories' },
  { label: 'About', href: '/about' },
];

/** The blog has its own short header: its name, its four pages, the theme and a way back to the main site. */
export default function SiteHeader() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useCarbonTheme();
  return (
    <header className="np-header">
      <SkipToContent href="#main-content" />
      <div className="np-header__inner">
        <Link prefetch={false} href="/" className="np-header__brand" aria-label="KmerHosting Blog, first page">
          <img className="kh-dark-only" src={at('/brand/logo-white-transparent.png')} alt="" width="28" height="28" />
          <img className="kh-light-only" src={at('/brand/logo-blue-transparent.png')} alt="" width="28" height="28" />
          <span>KmerHosting Blog</span>
        </Link>
        <nav className="np-header__nav" aria-label="Blog">
          <ul>
            {LINKS.map(({ label, href }) => (
              <li key={href}><Link prefetch={false} href={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="np-header__actions">
          <button type="button" className="np-header__theme" onClick={toggleTheme} aria-label={theme === 'g100' ? 'Use light theme' : 'Use dark theme'}>
            <Light size={20} className="kh-dark-only" />
            <Asleep size={20} className="kh-light-only" />
          </button>
          <Button href="https://kmerhosting.com" size="sm">Visit KmerHosting</Button>
        </div>
      </div>
      <div className="kh-scroll-progress" aria-hidden="true" />
    </header>
  );
}
