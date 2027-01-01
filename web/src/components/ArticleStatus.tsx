'use client';

import type { ComponentType } from 'react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, ComposedModal, ModalBody, ModalHeader } from '@carbon/react';
import { Chat, ChevronRight, Email, Headset, Home, Launch, Phone, Renew } from '@carbon/icons-react';
import { useI18n } from '@/components/I18n';
import { blogPath, mainSite } from '@/lib/site';
import { control } from '@/lib/tracking';
import '@/styles/article.css';

type IconType = ComponentType<{ size?: number; className?: string; 'aria-hidden'?: 'true' }>;

type Row = { icon: IconType; end: IconType; title: string; detail?: string; href: string; external?: boolean; chat?: boolean };

function SupportButton() {
  const [opened, setOpened] = useState(false);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const { locale, t } = useI18n();
  const SUPPORT: Row[] = [
    { icon: Email, end: Launch, title: t.email, detail: 'support@kmerhosting.com', href: 'mailto:support@kmerhosting.com' },
    { icon: Chat, end: ChevronRight, title: t.liveChat, href: mainSite(locale, '/support'), chat: true },
    { icon: Phone, end: Launch, title: 'WhatsApp', detail: '+237 694 19 34 93', href: 'https://wa.me/237694193493', external: true },
  ];
  return (
    <>
      <Button
        ref={button}
        kind="tertiary"
        renderIcon={Headset}
        aria-haspopup="dialog"
        {...control('status.support', 'middle')}
        onClick={() => { setOpened(true); setOpen(true); }}
      >
        {t.contactSupport}
      </Button>
      {opened ? createPortal(
        <ComposedModal
          open={open}
          size="xs"
          className="kh-blog-page-support"
          aria-label={t.contactSupport}
          selectorPrimaryFocus=".kh-blog-page-support__row"
          launcherButtonRef={button}
          onClose={() => { setOpen(false); }}
        >
          <ModalHeader title={t.contactSupport} iconDescription={t.close} />
          <ModalBody>
            <ul>
              {SUPPORT.map(({ icon: Icon, end: End, title, detail, href, external, chat }) => (
                <li key={title}>
                  <a
                    className="kh-blog-page-support__row"
                    href={href}
                    onClick={() => setOpen(false)}
                    {...(chat ? { 'data-kh-livechat': '' } : {})}
                    {...control('status.contact', 'dialog')}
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
  const { locale, t } = useI18n();
  const home = blogPath(locale);
  return (
    <section className="kh-blog-page-status" aria-labelledby="kh-blog-page-status-title" role={notFound ? undefined : 'alert'}>
      <div className="kh-blog-page-status__glow" aria-hidden="true" />
      <p className="kh-blog-page-status__code" aria-hidden="true">{notFound ? '404' : '500'}</p>
      <div className="kh-blog-page-status__body">
        <h1 id="kh-blog-page-status-title">{notFound ? t.notFound : t.serverError}</h1>
        <p>{notFound ? t.notFoundText : t.serverErrorText}</p>
        <div className="kh-blog-page-status__actions">
          {notFound ? (
            <>
              <Button href={home} renderIcon={Home} {...control('status.home', 'middle')}>{t.goHome}</Button>
              <SupportButton />
            </>
          ) : (
            <>
              <Button type="button" renderIcon={Renew} onClick={() => window.location.reload()} {...control('status.retry', 'middle')}>{t.tryAgain}</Button>
              <Button kind="tertiary" href={home} renderIcon={Home} {...control('status.home', 'middle')}>{t.goHome}</Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
