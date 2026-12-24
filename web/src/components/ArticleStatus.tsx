'use client';

import type { ComponentType } from 'react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, ComposedModal, ModalBody, ModalHeader } from '@carbon/react';
import { Chat, ChevronRight, Email, Headset, Home, Launch, Phone, Renew } from '@carbon/icons-react';
import { at } from '@/lib/site';
import '@/styles/article.css';

type IconType = ComponentType<{ size?: number; className?: string; 'aria-hidden'?: 'true' }>;

const SUPPORT: { icon: IconType; end: IconType; title: string; detail?: string; href: string; external?: boolean }[] = [
  { icon: Email, end: Launch, title: 'Email', detail: 'support@kmerhosting.com', href: 'mailto:support@kmerhosting.com' },
  { icon: Chat, end: ChevronRight, title: 'Live chat', href: 'https://kmerhosting.com/support' },
  { icon: Phone, end: Launch, title: 'WhatsApp', detail: '+237 694 19 34 93', href: 'https://wa.me/237694193493', external: true },
];

function SupportButton() {
  const [opened, setOpened] = useState(false);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button
        ref={button}
        kind="tertiary"
        renderIcon={Headset}
        aria-haspopup="dialog"
        onClick={() => { setOpened(true); setOpen(true); }}
      >
        Contact support
      </Button>
      {opened ? createPortal(
        <ComposedModal
          open={open}
          size="xs"
          className="kh-blog-page-support"
          aria-label="Contact support"
          selectorPrimaryFocus=".kh-blog-page-support__row"
          launcherButtonRef={button}
          onClose={() => { setOpen(false); }}
        >
          <ModalHeader title="Contact support" iconDescription="Close" />
          <ModalBody>
            <ul>
              {SUPPORT.map(({ icon: Icon, end: End, title, detail, href, external }) => (
                <li key={title}>
                  <a
                    className="kh-blog-page-support__row"
                    href={href}
                    onClick={() => setOpen(false)}
                    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    <Icon size={20} aria-hidden="true" />
                    <span><strong>{title}</strong>{detail ? <small>{detail}</small> : null}</span>
                    <End size={16} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </ModalBody>
        </ComposedModal>,
        document.body,
      ) : null}
    </>
  );
}

/** The 404 and 500 screens of kmerhosting.com: outlined code, HTTP phrase, one line, two actions. */
export default function ArticleStatus({ kind }: { kind: 'notFound' | 'error' }) {
  const notFound = kind === 'notFound';
  return (
    <section className="kh-blog-page-status" aria-labelledby="kh-blog-page-status-title" role={notFound ? undefined : 'alert'}>
      <div className="kh-blog-page-status__glow" aria-hidden="true" />
      <p className="kh-blog-page-status__code" aria-hidden="true">{notFound ? '404' : '500'}</p>
      <div className="kh-blog-page-status__body">
        <h1 id="kh-blog-page-status-title">{notFound ? 'Not Found' : 'Internal Server Error'}</h1>
        <p>{notFound ? 'This page does not exist or has moved.' : 'The page could not be displayed. Try again in a moment.'}</p>
        <div className="kh-blog-page-status__actions">
          {notFound ? (
            <>
              <Button href={at('/')} renderIcon={Home}>Go to home</Button>
              <SupportButton />
            </>
          ) : (
            <>
              <Button type="button" renderIcon={Renew} onClick={() => window.location.reload()}>Try again</Button>
              <Button kind="tertiary" href={at('/')} renderIcon={Home}>Go to home</Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
