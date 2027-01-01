'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const banner: React.CSSProperties = {
  position: 'fixed',
  insetInlineEnd: '1rem',
  insetBlockEnd: '1rem',
  zIndex: 9000,
  display: 'flex',
  alignItems: 'center',
  gap: '0.75rem',
  maxWidth: 'calc(100vw - 2rem)',
  padding: '0.625rem 0.875rem',
  background: '#f1c21b',
  color: '#161616',
  fontSize: '0.875rem',
  lineHeight: 1.3,
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
};

/**
 * Shown on an article page in draft mode only (the admin's Preview): says that this is the draft,
 * and lets the editor leave the preview. In the admin's preview panel, the page reloads its data
 * when Strapi says the draft was saved (message "strapiUpdate" from the admin around the frame).
 */
export default function PreviewBanner() {
  const router = useRouter();
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source === window.parent && window.parent !== window && event.data?.type === 'strapiUpdate') router.refresh();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [router]);
  return (
    <div role="status" style={banner} lang="fr">
      <strong>Aperçu du brouillon — <span lang="en">Draft preview</span></strong>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a route handler (it clears the draft-mode cookie), not a page */}
      <a data-kh-notrack href="/blog/preview/exit" style={{ color: 'inherit', textDecoration: 'underline' }}>
        Quitter l’aperçu
      </a>
    </div>
  );
}
