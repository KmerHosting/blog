import { Breadcrumb, BreadcrumbItem, Column, Grid } from '@carbon/react';
import ArticleCard from '@/components/ArticleCard';
import { getArticles } from '@/lib/strapi';

export default async function NewsPage() {
  const articles = await getArticles();
  const latest = articles.slice(0, 6);

  return (
    <section className="listing-page" aria-labelledby="news-title">
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <Breadcrumb noTrailingSlash>
            <BreadcrumbItem href="/">Home</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>News</BreadcrumbItem>
          </Breadcrumb>
        </Column>
        <Column sm={4} md={6} lg={10} className="listing-page__intro">
          <p className="section-label">News</p>
          <h1 id="news-title">Updates from KmerHosting.</h1>
          <p>Recent publication updates and context for people running websites and infrastructure.</p>
        </Column>
        <Column sm={4} md={8} lg={16}>
          {latest.length ? (
            <Grid narrow className="listing-grid">
              {latest.map((article) => (
                <Column sm={4} md={4} lg={8} key={article.slug}>
                  <ArticleCard article={article} />
                </Column>
              ))}
            </Grid>
          ) : <p className="empty-copy">No updates are published yet.</p>}
        </Column>
      </Grid>
    </section>
  );
}
