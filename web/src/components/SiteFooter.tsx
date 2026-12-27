import Link from 'next/link';
import { NATIVE_NAMES, type Locale } from '@/lib/i18n';
import { messages } from '@/lib/messages';
import { blogPath, mainSite } from '@/lib/site';
import { getLiveLocales, getPageTexts } from '@/lib/strapi';

/** Only what a reader needs. The full list of links lives on kmerhosting.com. */
export default async function SiteFooter({ locale }: { locale: Locale }) {
  const [{ footerText }, live] = await Promise.all([getPageTexts(locale), getLiveLocales()]);
  const t = messages(locale);
  const blog = [[t.news, '/news'], [t.guides, '/guides'], [t.stories, '/stories'], [t.about, '/about']] as const;
  const kmerhosting = [
    ['kmerhosting.com', mainSite(locale, '/')],
    [t.vpsHosting, mainSite(locale, '/vps-hosting')],
    [t.pricing, mainSite(locale, '/pricing')],
    // The documentation is only in English.
    [t.documentation, mainSite('en', '/docs')],
    [t.support, mainSite(locale, '/support')],
    [t.systemStatus, 'https://status.kmerhosting.com'],
  ];
  const legal = [[t.privacy, mainSite(locale, '/privacy')], [t.terms, mainSite(locale, '/terms')], [t.cookies, mainSite(locale, '/cookies')]];
  return (
    <footer className="np-footer" aria-label={t.footer}>
      <div className="np-footer__inner">
        <div className="np-footer__about">
          <Link prefetch={false} href={blogPath(locale)} className="np-footer__name">KmerHosting Blog</Link>
          <p>{footerText}</p>
        </div>
        <nav aria-label={t.blogPages}>
          <h2>{t.blogNav}</h2>
          <ul>{blog.map(([label, href]) => <li key={href}><Link prefetch={false} href={blogPath(locale, href)}>{label}</Link></li>)}</ul>
        </nav>
        <nav aria-label="KmerHosting">
          <h2>KmerHosting</h2>
          <ul>{kmerhosting.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
        </nav>
        {live.length > 1 ? (
          <nav aria-label={t.languages}>
            <h2>{t.languages}</h2>
            <ul>
              {live.map((code) => (
                <li key={code}>
                  <a href={blogPath(code)} hrefLang={code} lang={code} aria-current={code === locale ? 'page' : undefined}>{NATIVE_NAMES[code]}</a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
      <div className="np-footer__legal">
        <p>© {new Date().getFullYear()} KmerHosting</p>
        <ul>{legal.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
      </div>
    </footer>
  );
}
