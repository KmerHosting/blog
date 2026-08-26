import Link from 'next/link';

const nav = [
  ['Topics', '/?topic=Infrastructure'],
  ['Guides', '/guides'],
  ['News', '/news'],
  ['Company', '/about'],
] as const;

export default function SiteHeader() {
  return <><a className="portal-skip-link" href="#main-content">Skip to content</a><header className="portal-header">
    <div className="portal-container portal-header-inner">
      <Link className="portal-brand" href="/" aria-label="KmerHosting Blog home"><span>KmerHosting</span><em>Blog</em></Link>
      <nav className="portal-nav" aria-label="Primary navigation">
        {nav.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
      <Link className="portal-header-cta" href="/#articles">View articles <span aria-hidden="true">→</span></Link>
      <details className="portal-mobile-menu">
        <summary aria-label="Open navigation">Menu</summary>
        <nav aria-label="Mobile navigation">
          {nav.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
          <Link href="/#articles">View articles</Link>
        </nav>
      </details>
    </div>
  </header></>;
}
