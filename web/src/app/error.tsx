'use client';

import { Button, InlineNotification } from '@carbon/react';
import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <section className="system-state" role="alert">
      <p className="section-label">Temporarily unavailable</p>
      <h1>We couldn’t load this page.</h1>
      <InlineNotification
        kind="error"
        lowContrast
        hideCloseButton
        title="Blog content could not be loaded"
        subtitle="Try again in a moment, or return to the article index."
      />
      <div className="system-state__actions">
        <Button type="button" onClick={reset}>Try again</Button>
        <Button kind="tertiary" href="/">Back to the blog</Button>
      </div>
    </section>
  );
}
