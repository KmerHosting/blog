import type { Metadata } from 'next';
import { Breadcrumb, BreadcrumbItem, Column, Grid } from '@carbon/react';
import ArticleCard from '@/components/ArticleCard';
import { at } from '@/lib/site';
import { getArticles } from '@/lib/strapi';

export const metadata: Metadata = {
  title: 'Guides',
  description: 'Hosting, infrastructure, security, email and database guides from the KmerHosting team.',
  alternates: { canonical: '/blog/guides' },
  openGraph: { type: 'website', siteName: 'KmerHosting Blog', title: 'Guides | KmerHosting Blog', description: 'Hosting, infrastructure, security, email and database guides from the KmerHosting team.', url: '/blog/guides' },
};

export default async function GuidesPage() {
  const articles = await getArticles();

  return (
    <>
      <section className="page-header" aria-labelledby="guides-title">
        <Grid>
          <Column sm={4} md={8} lg={16}>
            <Breadcrumb noTrailingSlash className="page-breadcrumb">
              <BreadcrumbItem href={at('/')}>Home</BreadcrumbItem>
              <BreadcrumbItem isCurrentPage>Guides</BreadcrumbItem>
            </Breadcrumb>
            <h1 id="guides-title" className="page-header__title">Practical guides for your next build.</h1>
            <p className="page-header__subtitle">Hosting, infrastructure, security, email and database guides from the KmerHosting team.</p>
          </Column>
        </Grid>
      </section>
      <section className="section" aria-label="Guides">
        <Grid>
          <Column sm={4} md={8} lg={16}>
            {articles.length ? (
              <ul className="article-grid">
                {articles.map((article) => (
                  <li key={article.slug}><ArticleCard article={article} /></li>
                ))}
              </ul>
            ) : <p className="empty-copy">No guides yet.</p>}
          </Column>
        </Grid>
      </section>
    </>
  );
}
