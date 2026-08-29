import { Button } from '@carbon/react';

export default function NotFound() {
  return (
    <section className="system-state">
      <p className="section-label">404</p>
      <h1>That article is not available.</h1>
      <p>The link may have changed, or the article may still be in draft.</p>
      <div className="system-state__actions">
        <Button href="/">Back to the blog</Button>
      </div>
    </section>
  );
}
