/* eslint-disable @next/next/no-img-element */
'use client';

import {
  Accordion,
  AccordionItem,
  Button,
  Column,
  Grid,
  Link as CarbonLink,
  TextInput,
  Theme,
} from '@carbon/react';
import {
  Email,
  LogoGithub,
  LogoLinkedin,
  LogoSlack,
  LogoX,
  LogoYoutube,
} from '@carbon/react/icons';
import { useState } from 'react';

type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
  status?: boolean;
};

type FooterGroup = {
  title: string;
  links: FooterLink[];
};

// Same groups, links and order as the kmerhosting.com footer (website components/site-footer.tsx).
const site = (path: string) => `https://kmerhosting.com${path}`;
const services: FooterLink[] = [
  ['Domain Registration', 'domain-registration'],
  ['Email Hosting', 'email-hosting'],
  ['LXC VPS Hosting', 'lxc-vps-hosting'],
  ['KVM VPS Hosting (Out of stock)', 'kvm-vps-hosting'],
  ['DirectAdmin Shared Hosting', 'shared-hosting-directadmin'],
  ['cPanel Shared Hosting', 'shared-hosting-cpanel'],
  ['Free Hosting', 'free-hosting'],
  ['PHP Hosting', 'php-hosting'],
  ['WordPress Hosting', 'wordpress-hosting'],
  ['Node.js Hosting', 'nodejs-hosting'],
  ['Python Hosting', 'python-hosting'],
  ['Laravel Hosting', 'laravel-hosting'],
  ['DirectAdmin Reseller Hosting', 'reseller-hosting-directadmin'],
].map(([label, slug]) => ({ label, href: site(`/services/${slug}`) }));
const resources: FooterLink[] = [
  { label: 'Pricing', href: site('/pricing') },
  { label: 'Forum', href: 'https://forum.kmerhosting.com', external: true },
  { label: 'Blog', href: 'https://blog.kmerhosting.com', external: true },
];
const help: FooterLink[] = [
  { label: 'FAQ', href: site('/faq') },
  { label: 'Help center', href: site('/help') },
  { label: 'Documentation', href: site('/docs') },
  { label: 'Support', href: site('/support') },
  { label: 'Live chat', href: site('/support') },
];
const company: FooterLink[] = [
  { label: 'About us', href: site('/about') },
  { label: 'Partners', href: site('/partners') },
  { label: 'Affiliate program', href: site('/affiliates') },
  { label: 'Infrastructure & providers', href: site('/infrastructure') },
  { label: 'SLA & availability', href: site('/sla') },
  { label: 'System status', href: 'https://status.kmerhosting.com', external: true, status: true },
  { label: 'Sitemap', href: site('/sitemap') },
  { label: 'Changelog', href: site('/changelog') },
  { label: 'Contact us', href: 'mailto:hello@kmerhosting.com' },
  { label: 'Contact sales', href: 'mailto:sales@kmerhosting.com?subject=Sales%20inquiry' },
  { label: 'Careers', href: 'mailto:hello@kmerhosting.com?subject=Careers' },
];
const developers: FooterLink[] = [
  { label: 'Integrations', href: site('/integrations') },
  { label: 'MCP', href: site('/docs/developer/mcp') },
  { label: 'API', href: site('/docs/developer/rest-api') },
  { label: 'SDK', href: site('/docs/developer/sdk') },
  { label: 'CLI', href: site('/docs/developer/cli') },
  { label: 'GitHub', href: 'https://github.com/KmerHosting', external: true },
];
const legal: FooterLink[] = [
  { label: 'Privacy', href: site('/privacy') },
  { label: 'Terms', href: site('/terms') },
  { label: 'Refund', href: site('/refund') },
  { label: 'Cookie', href: site('/cookies') },
  { label: 'AI usage', href: site('/ai-usage') },
  { label: 'Trademark guidelines', href: site('/trademark-guidelines') },
  { label: 'Third-party notices', href: site('/third-party-notices') },
];

// Same column order as kmerhosting.com: services + developers, legal + resources, company + help.
const groupColumns: FooterGroup[][] = [
  [{ title: 'Services', links: services }, { title: 'Developers', links: developers }],
  [{ title: 'Legal', links: legal }, { title: 'Resources', links: resources }],
  [{ title: 'Company', links: company }, { title: 'Help', links: help }],
];

function FooterLinks({ group }: { group: FooterGroup }) {
  return (
    <nav aria-label={`${group.title} links`}>
      <ul className="site-footer__group-list">
        {group.links.map((item) => (
          <li key={`${group.title}-${item.label}`}>
            <CarbonLink
              href={item.href}
              {...(item.external ? { target: '_blank', rel: 'noreferrer' } : {})}
              {...(item.status ? { 'aria-label': 'System Status — live status page' } : {})}
            >
              {item.status ? (
                <span className="site-footer__status-link">
                  {item.label}
                  <span className="site-footer__status-dot" aria-hidden="true" />
                </span>
              ) : <span>{item.label}</span>}
            </CarbonLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function FooterGroupBlock({ group }: { group: FooterGroup }) {
  return (
    <div className="site-footer__group">
      <div className="site-footer__group-desktop">
        <h2 className="site-footer__group-title">{group.title}</h2>
        <FooterLinks group={group} />
      </div>
      <Accordion align="end" size="lg" className="site-footer__group-mobile">
        <AccordionItem title={group.title}>
          <FooterLinks group={group} />
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function NewsletterSignup() {
  const [invalid, setInvalid] = useState(false);
  const [message, setMessage] = useState('');

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      setInvalid(true);
      setMessage('Enter a valid email address.');
      return;
    }
    setInvalid(false);
    setMessage('');
    window.location.assign(`https://dash.kmerhosting.com/newsletter/#email=${encodeURIComponent(email)}`);
  };

  return (
    <div className="site-footer__newsletter">
      <p className="site-footer__newsletter-title">Newsletter</p>
      <p className="site-footer__newsletter-copy">Stay updated with our latest news.</p>
      <form className="site-footer__newsletter-form" onSubmit={submit} noValidate>
        <TextInput
          id="footer-newsletter-email"
          name="email"
          labelText="Email address"
          type="email"
          autoComplete="email"
          invalid={invalid}
          invalidText={message}
          size="sm"
          required
        />
        <Button type="submit" size="sm" renderIcon={Email}>Subscribe</Button>
      </form>
    </div>
  );
}

function CookieSettings() {
  const openCookieSettings = () => {
    const cookiebot = (window as Window & { Cookiebot?: { renew?: () => void } }).Cookiebot;
    if (cookiebot?.renew) cookiebot.renew();
    else window.location.assign('https://kmerhosting.com/cookies');
  };

  return (
    <Button type="button" kind="ghost" size="sm" className="site-footer__cookie-settings" onClick={openCookieSettings}>
      Cookie settings
    </Button>
  );
}

export default function SiteFooter() {
  return (
    <Theme theme="g100">
      <footer className="site-footer" id="contact" aria-label="Footer">
        <div className="site-footer__groups">
          <Grid>
            <Column sm={4} md={8} lg={4} className="site-footer__brand-column">
              <CarbonLink className="site-footer__brand-link" href="https://kmerhosting.com" aria-label="KmerHosting home">
                <img className="site-footer__brand-image" src="/brand/logo_transparent_white.png" alt="KmerHosting" width="40" height="40" />
              </CarbonLink>
              <NewsletterSignup />
            </Column>
            <Column sm={4} md={8} lg={12} className="site-footer__navigation-column">
              <div className="site-footer__group-columns">
                {groupColumns.map((column, index) => (
                  <div className="site-footer__group-stack" key={index}>
                    {column.map((group) => <FooterGroupBlock group={group} key={group.title} />)}
                  </div>
                ))}
              </div>
            </Column>
          </Grid>
        </div>
        <div className="site-footer__utility">
          <Grid>
            <Column sm={4} md={8} lg={12}>
              <div className="site-footer__utility-inner">
                <div className="site-footer__bottom">
                  <span>© {new Date().getFullYear()} KmerHosting. All rights reserved.</span>
                  <CookieSettings />
                </div>
                <div className="site-footer__social-inner">
                  <span className="site-footer__social-label">Follow KmerHosting</span>
                  <div className="site-footer__socials" aria-label="Social links">
                    <CarbonLink href="https://github.com/KmerHosting" target="_blank" rel="noreferrer" aria-label="KmerHosting on GitHub"><LogoGithub size={20} /></CarbonLink>
                    <CarbonLink href="https://www.youtube.com/@kmerhosting" target="_blank" rel="noreferrer" aria-label="KmerHosting on YouTube"><LogoYoutube size={20} /></CarbonLink>
                    <CarbonLink href="https://kmerhostingworkspace.slack.com" target="_blank" rel="noreferrer" aria-label="KmerHosting on Slack"><LogoSlack size={20} /></CarbonLink>
                    <CarbonLink href="https://www.linkedin.com/company/kmerhosting" target="_blank" rel="noreferrer" aria-label="KmerHosting on LinkedIn"><LogoLinkedin size={20} /></CarbonLink>
                    <CarbonLink href="https://x.com/kmerhosting" target="_blank" rel="noreferrer" aria-label="KmerHosting on X"><LogoX size={20} /></CarbonLink>
                  </div>
                </div>
              </div>
            </Column>
          </Grid>
        </div>
      </footer>
    </Theme>
  );
}
