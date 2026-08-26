import Link from 'next/link';

type FooterLink = { label: string; href: string; external?: boolean; status?: boolean };
type FooterGroup = { title: string; links: FooterLink[] };

const groups: FooterGroup[] = [
  { title: 'Services', links: [
    ['Domain Registration', '/services/domain-registration'], ['Email Hosting', '/services/email-hosting'], ['LXC VPS Hosting', '/services/lxc-vps-hosting'], ['KVM VPS Hosting (Out of stock)', '/services/kvm-vps-hosting'], ['DirectAdmin Shared Hosting', '/services/shared-hosting-directadmin'], ['cPanel Shared Hosting', '/services/shared-hosting-cpanel'], ['DirectAdmin Reseller Hosting (Coming soon)', '/services/reseller-hosting'], ['Bare Metal Servers (Coming soon)', '/services/bare-metal-server'], ['Database Hosting (Coming soon)', '/services/database-hosting'], ['SSL Certificates (Coming soon)', '/services/ssl-certificates'],
  ].map(([label, href]) => ({ label, href: `https://kmerhosting.com${href}` })) },
  { title: 'Developers', links: [
    ['Documentation', 'https://kmerhosting.com/docs', true], ['API Reference', 'https://kmerhosting.com/docs', true], ['SDK', 'https://github.com/KmerHosting/sdk', true], ['CLI', 'https://github.com/KmerHosting/cli', true], ['MCP', 'https://github.com/KmerHosting/mcp', true], ['GitHub', 'https://github.com/KmerHosting', true],
  ].map(([label, href, external]) => ({ label: String(label), href: String(href), external: Boolean(external) })) },
  { title: 'Products', links: [
    ['Webcpl (Coming soon)', '/products/webcpl'], ['KmerHosting Drive (Coming soon)', '/products/kmerhosting-drive'], ['wFileManager', '/products/wfilemanager'], ['KmerHosting AI Agent (Coming soon)', '/products/kmerhosting-ai-agent'],
  ].map(([label, href]) => ({ label, href: `https://kmerhosting.com${href}` })) },
  { title: 'Legal', links: [
    ['Privacy', '/privacy'], ['Terms', '/terms'], ['Refund', '/refund'], ['Cookie', '/cookies'], ['AI Usage', '/ai-usage'],
  ].map(([label, href]) => ({ label, href: `https://kmerhosting.com${href}` })) },
  { title: 'Resources', links: [
    ['FAQ', 'https://kmerhosting.com/#faq'], ['Blog', 'https://blog.kmerhosting.com'], ['System Status', 'https://status.kmerhosting.com', true, true],
  ].map(([label, href, external, status]) => ({ label: String(label), href: String(href), external: Boolean(external), status: Boolean(status) })) },
  { title: 'Company', links: [
    ['Careers', 'mailto:hello@kmerhosting.com?subject=Careers'], ['Contact', 'mailto:hello@kmerhosting.com'], ['About Us', 'https://kmerhosting.com/#about'], ['System Status', 'https://status.kmerhosting.com', true, true],
  ].map(([label, href, external, status]) => ({ label: String(label), href: String(href), external: Boolean(external), status: Boolean(status) })) },
  { title: 'Support', links: [
    ['Help', 'https://help.kmerhosting.com', true], ['Send us a mail', 'mailto:support@kmerhosting.com'], ['Live chat', 'https://kmerhosting.com/#brevoConversationsExpanded'],
  ].map(([label, href, external]) => ({ label: String(label), href: String(href), external: Boolean(external) })) },
];

function FooterGroup({ group }: { group: FooterGroup }) {
  const links = <nav aria-label={`${group.title} links`}><ul className="site-footer-list">{group.links.map((link) => <li key={`${group.title}-${link.label}`}><a href={link.href} {...(link.external ? { target: '_blank', rel: 'noreferrer' } : {})}>{link.status ? <span className="site-footer-status-link">{link.label}<span className="site-footer-status-dot" aria-hidden="true" /></span> : link.label}</a></li>)}</ul></nav>;
  return <div className="site-footer-group"><div className="site-footer-group-desktop"><h2>{group.title}</h2>{links}</div><details className="site-footer-group-mobile"><summary>{group.title}</summary>{links}</details></div>;
}

export default function SiteFooter() {
  return <footer className="portal-footer site-footer" aria-label="Footer">
    <div className="portal-container site-footer-groups"><div className="site-footer-brand-column"><Link className="site-footer-brand" href="/" aria-label="KmerHosting Blog home"><span>KmerHosting</span><em>Blog</em></Link><div className="site-footer-newsletter"><h2>Newsletter</h2><p>Stay updated with our latest news.</p><form action="https://kmerhosting.com/#newsletter" method="get"><label htmlFor="blog-footer-newsletter-email">Email address</label><input id="blog-footer-newsletter-email" name="email" type="email" autoComplete="email" required /><button type="submit">Subscribe <span aria-hidden="true">→</span></button></form></div></div><div className="site-footer-navigation"><div className="site-footer-columns">{groups.map((group) => <FooterGroup group={group} key={group.title} />)}</div></div></div>
    <div className="site-footer-utility"><div className="portal-container"><p className="site-footer-currency">Currency note for Cameroonian users: 570 XAF = 1 USD is our fixed commercial rate and may differ from the current market rate.</p><div className="site-footer-utility-inner"><div className="site-footer-bottom">© {new Date().getFullYear()} KmerHosting. All rights reserved.</div><div className="site-footer-social"><span>Follow KmerHosting</span><div className="site-footer-socials" aria-label="Social links"><a href="https://github.com/KmerHosting" target="_blank" rel="noreferrer" aria-label="KmerHosting on GitHub">GH</a><a href="https://www.youtube.com/@kmerhosting" target="_blank" rel="noreferrer" aria-label="KmerHosting on YouTube">YT</a><a href="https://kmerhostingworkspace.slack.com" target="_blank" rel="noreferrer" aria-label="KmerHosting on Slack">SL</a><a href="https://www.linkedin.com/company/kmerhosting" target="_blank" rel="noreferrer" aria-label="KmerHosting on LinkedIn">in</a><a href="https://x.com/kmerhosting" target="_blank" rel="noreferrer" aria-label="KmerHosting on X">X</a></div></div></div></div></div>
  </footer>;
}
