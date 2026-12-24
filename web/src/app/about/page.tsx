import type { Metadata } from 'next';
import { Column, Grid, Tile } from '@carbon/react';
import ArticleAboutLink from '@/components/ArticleAboutLink';
import ArticleBreadcrumb from '@/components/ArticleBreadcrumb';
import '@/styles/article.css';

const description = 'The KmerHosting Blog documents practical patterns for hosting, infrastructure, security and service operations.';

export const metadata: Metadata = {
  title: 'About',
  description,
  alternates: { canonical: '/blog/about' },
  openGraph: { type: 'website', siteName: 'KmerHosting Blog', title: 'About the KmerHosting Blog', description, url: '/blog/about' },
  twitter: { card: 'summary', title: 'About the KmerHosting Blog', description },
};

export default function AboutPage() {
  return (
    <section className="kh-blog-page" aria-labelledby="about-title">
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <ArticleBreadcrumb items={[{ label: 'Home', href: '/' }]} current="About" />
          <header className="kh-blog-page__header">
            <h1 id="about-title">Technical writing grounded in real operations.</h1>
            <p>{description}</p>
          </header>
          <div className="kh-blog-page__panels">
            <Tile>
              <h2>Practical by design</h2>
              <p>Articles focus on decisions, configuration and operating context rather than generic marketing copy.</p>
            </Tile>
            <Tile>
              <h2>Connected to the platform</h2>
              <p>Service-specific information links back to the current KmerHosting website and dedicated service portals.</p>
            </Tile>
          </div>
          <ArticleAboutLink />
        </Column>
      </Grid>
    </section>
  );
}
