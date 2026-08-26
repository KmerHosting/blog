import Link from 'next/link';

const explore = [
  ['All articles', '/'],
  ['Infrastructure', '/?topic=Infrastructure'],
  ['Security', '/?topic=Security'],
  ['Databases', '/?topic=Databases'],
] as const;

export default function SiteFooter() {
  return <footer className="portal-footer">
    <div className="portal-container portal-footer-grid">
      <div className="portal-footer-intro"><Link className="portal-brand" href="/"><span>KmerHosting</span><em>Blog</em></Link><p>Practical infrastructure knowledge for faster, safer and more reliable products.</p></div>
      <div><h2>Explore</h2>{explore.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</div>
      <div><h2>Company</h2><a href="https://kmerhosting.com">KmerHosting</a><a href="https://kmerhosting.com/support">Support</a><a href="mailto:hello@kmerhosting.com">Contact</a></div>
      <div><h2>Keep building</h2><p>Use the guides, then move to the infrastructure that fits your project.</p><a className="portal-footer-link" href="https://kmerhosting.com">Explore KmerHosting <span aria-hidden="true">→</span></a></div>
    </div>
    <div className="portal-container portal-footer-bottom">© {new Date().getFullYear()} KmerHosting LLC.</div>
  </footer>;
}
