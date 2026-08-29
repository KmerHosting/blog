import { Breadcrumb, BreadcrumbItem, Column, Grid } from '@carbon/react';
import ArticleCard from '@/components/ArticleCard';
import { getArticles } from '@/lib/strapi';

export default async function GuidesPage() {
  const articles = await getArticles();

  return (
    <section className="listing-page" aria-labelledby="guides-title">
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <Breadcrumb noTrailingSlash>
            <BreadcrumbItem href="/">Home</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>Guides</BreadcrumbItem>
          </Breadcrumb>
        </Column>
        <Column sm={4} md={6} lg={10} className="listing-page__intro">
          <p className="section-label">Guides</p>
          <h1 id="guides-title">Practical guides for your next build.</h1>
          <p>Hosting, infrastructure, security, email and database guidance from the KmerHosting team.</p>
        </Column>
        <Column sm={4} md={8} lg={16}>
          {articles.length ? (
            <Grid narrow className="listing-grid">
              {articles.map((article) => (
                <Column sm={4} md={4} lg={8} key={article.slug}>
                  <ArticleCard article={article} />
                </Column>
              ))}
            </Grid>
          ) : <p className="empty-copy">No guides are published yet.</p>}
        </Column>
      </Grid>
    </section>
  );
}
