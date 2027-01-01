/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import LanguageMenu from '@/components/LanguageMenu';
import { SOURCE, type Locale } from '@/lib/i18n';
import { messages } from '@/lib/messages';
import { at, blogPath, mainSite } from '@/lib/site';
import { getLiveLocales, getPageTexts } from '@/lib/strapi';
import { control } from '@/lib/tracking';

/** The blog's own footer: its logo and line, its sections, the language selector and the legal pages. */
export default async function SiteFooter({ locale }: { locale: Locale }) {
  const [{ footerText }, live] = await Promise.all([getPageTexts(locale), getLiveLocales()]);
  const t = messages(locale);
  const blog = [[t.news, '/news'], [t.guides, '/guides'], [t.stories, '/stories'], [t.about, '/about']] as const;
  const legal = [[t.privacy, mainSite(locale, '/privacy')], [t.terms, mainSite(locale, '/terms')], [t.cookies, mainSite(locale, '/cookies')]];
  return (
    <footer className="np-footer" aria-label={t.footer} data-kh-zone="site.footer">
      <div className="np-footer__inner">
        <div className="np-footer__about">
          <Link prefetch={false} href={blogPath(locale)} className="np-footer__logo" aria-label={t.firstPage} {...control('site.home', 'footer')}>
            <img className="kh-dark-only" src={at('/brand/logo-white-transparent.png')} alt="" width="40" height="40" />
            <img className="kh-light-only" src={at('/brand/logo-blue-transparent.png')} alt="" width="40" height="40" />
          </Link>
          <p>{footerText}</p>
        </div>
        <nav aria-label={t.blogPages} className="np-footer__nav">
          <ul>
            {blog.map(([label, href]) => <li key={href}><Link prefetch={false} href={blogPath(locale, href)} {...control('site.section', 'footer')}>{label}</Link></li>)}
            {/* One feed for the whole blog, in English (app/(en)/blog/rss.xml). */}
            <li><a href={blogPath(SOURCE, '/rss.xml')} hrefLang={SOURCE} {...control('site.feed', 'footer')}>RSS</a></li>
          </ul>
        </nav>
        <div className="np-footer__language">
          <h2>{t.language}</h2>
          <LanguageMenu live={live} variant="footer" />
        </div>
      </div>
      <div className="np-footer__legal">
        <p>© {new Date().getFullYear()} KmerHosting</p>
        <ul>
          {legal.map(([label, href]) => <li key={href}><a href={href} {...control('site.legal', 'footer')}>{label}</a></li>)}
          {/* /visits.js opens the privacy choices here; without it, the link leads to the page that explains them. */}
          <li><a href={mainSite(locale, '/cookies')} data-kh-consent-open {...control('site.cookies', 'footer')}>{t.manageCookies}</a></li>
        </ul>
      </div>
    </footer>
  );
}
