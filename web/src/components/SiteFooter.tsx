import Link from 'next/link';
import { getPageTexts } from '@/lib/strapi';

const site = (path: string) => `https://kmerhosting.com${path}`;
const BLOG = [['News', '/news'], ['Guides', '/guides'], ['Stories', '/stories'], ['About', '/about']];
const KMERHOSTING = [
  ['kmerhosting.com', site('')],
  ['VPS Hosting', site('/vps-hosting')],
  ['Pricing', site('/pricing')],
  ['Documentation', site('/docs')],
  ['Support', site('/support')],
  ['System status', 'https://status.kmerhosting.com'],
];
const LEGAL = [['Privacy', site('/privacy')], ['Terms', site('/terms')], ['Cookies', site('/cookies')]];

/** Only what a reader needs. The full list of links lives on kmerhosting.com. */
export default async function SiteFooter() {
  const { footerText } = await getPageTexts();
  return (
    <footer className="np-footer" aria-label="Footer">
      <div className="np-footer__inner">
        <div className="np-footer__about">
          <Link prefetch={false} href="/" className="np-footer__name">KmerHosting Blog</Link>
          <p>{footerText}</p>
        </div>
        <nav aria-label="Blog pages">
          <h2>Blog</h2>
          <ul>{BLOG.map(([label, href]) => <li key={href}><Link prefetch={false} href={href}>{label}</Link></li>)}</ul>
        </nav>
        <nav aria-label="KmerHosting">
          <h2>KmerHosting</h2>
          <ul>{KMERHOSTING.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
        </nav>
      </div>
      <div className="np-footer__legal">
        <p>© {new Date().getFullYear()} KmerHosting</p>
        <ul>{LEGAL.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
      </div>
    </footer>
  );
}
