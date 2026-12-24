import { ChevronRight } from '@carbon/icons-react';

type Service = { name: string; text: string; href: string };

const VPS: Service = { name: 'VPS Hosting (LXC)', text: 'Linux servers with full root and SSH access.', href: '/services/lxc-vps-hosting' };
const SHARED: Service = { name: 'Shared Hosting', text: 'DirectAdmin or cPanel, with WordPress, PHP, Node.js and Python.', href: '/services/shared-hosting-cpanel' };

const SERVICES: Record<string, Service[]> = {
  Infrastructure: [VPS, SHARED],
  Performance: [SHARED],
  Security: [VPS],
  DevOps: [VPS],
  Databases: [{ name: 'Database Hosting', text: 'PostgreSQL, MariaDB, MongoDB, Redis or SQLite.', href: '/services/database-hosting' }],
  Email: [{ name: 'Email Hosting', text: 'Professional mailboxes on your own domain.', href: '/services/email-hosting' }],
  Domains: [{ name: 'Domains', text: 'Register, transfer and manage domain names and DNS.', href: '/services/domain-registration' }],
};

/** The KmerHosting pages that match the category of the article, then support. */
export default function ArticleService({ category }: { category: string }) {
  const links = [
    ...(SERVICES[category] ?? [{ name: 'All services', text: 'Hosting, servers, domains and email.', href: '/services' }]),
    { name: 'Support', text: 'Contact options and support scope.', href: '/support' },
  ];
  return (
    <section className="kh-article-service" aria-labelledby="kh-article-service-title">
      <h2 id="kh-article-service-title" className="kh-article__aside-title">On KmerHosting</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <a href={`https://kmerhosting.com${link.href}`}>
              <strong>{link.name}<ChevronRight size={16} aria-hidden="true" /></strong>
              <span>{link.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
