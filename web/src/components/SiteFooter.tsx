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

const services: FooterLink[] = [
  { label: 'Domain Registration', href: 'https://kmerhosting.com/services/domain-registration' },
  { label: 'Email Hosting', href: 'https://kmerhosting.com/services/email-hosting' },
  { label: 'LXC VPS Hosting', href: 'https://kmerhosting.com/services/lxc-vps-hosting' },
  { label: 'KVM VPS Hosting (Out of stock)', href: 'https://kmerhosting.com/services/kvm-vps-hosting' },
  { label: 'DirectAdmin Shared Hosting', href: 'https://kmerhosting.com/services/shared-hosting-directadmin' },
  { label: 'cPanel Shared Hosting', href: 'https://kmerhosting.com/services/shared-hosting-cpanel' },
  { label: 'PHP Hosting', href: 'https://kmerhosting.com/services/php-hosting' },
  { label: 'WordPress Hosting', href: 'https://kmerhosting.com/services/wordpress-hosting' },
  { label: 'Node.js Hosting', href: 'https://kmerhosting.com/services/nodejs-hosting' },
  { label: 'Python Hosting', href: 'https://kmerhosting.com/services/python-hosting' },
  { label: 'Laravel Hosting', href: 'https://kmerhosting.com/services/laravel-hosting' },
];

const products: FooterLink[] = [
  { label: 'wFileManager', href: 'https://kmerhosting.com/products/wfilemanager' },
];

const resources: FooterLink[] = [
  { label: 'FAQ', href: 'https://kmerhosting.com/faq' },
  { label: 'Help center', href: 'https://help.kmerhosting.com', external: true },
  { label: 'Forum', href: 'https://forum.kmerhosting.com', external: true },
  { label: 'Blog', href: 'https://blog.kmerhosting.com', external: true },
  { label: 'System Status', href: 'https://status.kmerhosting.com', external: true, status: true },
];

const company: FooterLink[] = [
  { label: 'About Us', href: 'https://kmerhosting.com/about' },
  { label: 'Infrastructure & Providers', href: 'https://kmerhosting.com/infrastructure' },
  { label: 'SLA & Availability', href: 'https://kmerhosting.com/sla' },
  { label: 'Support', href: 'https://kmerhosting.com/support' },
  { label: 'Roadmap', href: 'https://kmerhosting.com/roadmap' },
  { label: 'Contact', href: 'mailto:hello@kmerhosting.com' },
  { label: 'Careers', href: 'mailto:hello@kmerhosting.com?subject=Careers' },
];

const developers: FooterLink[] = [
  { label: 'GitHub', href: 'https://github.com/KmerHosting', external: true },
];

const legal: FooterLink[] = [
  { label: 'Privacy', href: 'https://kmerhosting.com/privacy' },
  { label: 'Terms', href: 'https://kmerhosting.com/terms' },
  { label: 'Refund', href: 'https://kmerhosting.com/refund' },
  { label: 'Cookie', href: 'https://kmerhosting.com/cookies' },
  { label: 'AI Usage', href: 'https://kmerhosting.com/ai-usage' },
];

const groupColumns: FooterGroup[][] = [
  [{ title: 'Services', links: services }, { title: 'Developers', links: developers }],
  [{ title: 'Products', links: products }, { title: 'Legal', links: legal }],
  [{ title: 'Resources', links: resources }, { title: 'Company', links: company }],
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
    window.location.assign(`https://dashboard.kmerhosting.com/newsletter/#email=${encodeURIComponent(email)}`);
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
                <img className="site-footer__brand-image" src="https://kmerhosting.com/brand/logo_label_transparent_resized.png" alt="KmerHosting" width="164" height="36" />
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
              <p className="site-footer__currency-note">
                Currency note for Cameroonian users: 570 XAF = 1 USD is our fixed commercial rate and may differ from the current market rate.
              </p>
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
