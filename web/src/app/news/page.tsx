import type { Metadata } from 'next';
import { Breadcrumb, BreadcrumbItem, Column, Grid } from '@carbon/react';
import ArticleCard from '@/components/ArticleCard';
import { at } from '@/lib/site';
import { getArticles } from '@/lib/strapi';

export const metadata: Metadata = {
  title: 'News',
  description: 'Recent articles and updates for people who run websites and servers.',
  alternates: { canonical: '/blog/news' },
  openGraph: { type: 'website', siteName: 'KmerHosting Blog', title: 'News | KmerHosting Blog', description: 'Recent articles and updates for people who run websites and servers.', url: '/blog/news' },
};

export default async function NewsPage() {
  const articles = (await getArticles()).slice(0, 6);

  return (
    <>
      <section className="page-header" aria-labelledby="news-title">
        <Grid>
          <Column sm={4} md={8} lg={16}>
            <Breadcrumb noTrailingSlash className="page-breadcrumb">
              <BreadcrumbItem href={at('/')}>Home</BreadcrumbItem>
              <BreadcrumbItem isCurrentPage>News</BreadcrumbItem>
            </Breadcrumb>
            <h1 id="news-title" className="page-header__title">Updates from KmerHosting.</h1>
            <p className="page-header__subtitle">Recent articles and updates for people who run websites and servers.</p>
          </Column>
        </Grid>
      </section>
      <section className="section" aria-label="News">
        <Grid>
          <Column sm={4} md={8} lg={16}>
            {articles.length ? (
              <ul className="article-grid">
                {articles.map((article) => (
                  <li key={article.slug}><ArticleCard article={article} /></li>
                ))}
              </ul>
            ) : <p className="empty-copy">No updates yet.</p>}
          </Column>
        </Grid>
      </section>
    </>
  );
}
