import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Launch } from '@carbon/icons-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  Grid,
  Tag,
  Tile,
} from '@carbon/react';
import ArticleBody from '@/components/ArticleBody';
import ArticleCard from '@/components/ArticleCard';
import { getArticle, getArticles } from '@/lib/strapi';

export async function generateStaticParams() {
  const articles = await getArticles().catch(() => []);
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return {};
  return {
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt,
    alternates: { canonical: `/articles/${article.slug}` },
    openGraph: { type: 'article', title: article.title, description: article.excerpt, url: `/articles/${article.slug}` },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [article, all] = await Promise.all([getArticle(slug), getArticles()]);
  if (!article) notFound();

  const related = all.filter((item) => item.slug !== article.slug && item.category === article.category).slice(0, 3);
  const published = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', { dateStyle: 'medium' })
    : 'Unpublished date';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    author: { '@type': 'Organization', name: article.author },
    publisher: { '@type': 'Organization', name: 'KmerHosting', url: 'https://kmerhosting.com' },
    mainEntityOfPage: `https://blog.kmerhosting.com/articles/${article.slug}`,
  };

  return (
    <article className="article-page">
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <Breadcrumb noTrailingSlash>
            <BreadcrumbItem href="/">Home</BreadcrumbItem>
            <BreadcrumbItem href={`/?topic=${encodeURIComponent(article.category)}`}>{article.category}</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>{article.title}</BreadcrumbItem>
          </Breadcrumb>
        </Column>
        <Column sm={4} md={8} lg={11} className="article-main">
          <header className="article-header">
            <Tag type="blue" size="sm">{article.category}</Tag>
            <h1>{article.title}</h1>
            <p className="article-lede">{article.excerpt}</p>
            <dl className="article-meta">
              <div><dt>Author</dt><dd>{article.author}</dd></div>
              <div><dt>Published</dt><dd>{published}</dd></div>
              <div><dt>Reading time</dt><dd>{article.readingTime} min</dd></div>
            </dl>
          </header>
          <ArticleBody blocks={article.content} />
          <div className="article-end">
            <Button kind="tertiary" href="/guides">Browse more guides</Button>
          </div>
        </Column>
        <Column sm={4} md={8} lg={5} className="article-aside">
          <Tile className="article-aside__tile">
            <p className="section-label">Article details</p>
            <h2>{article.category}</h2>
            <p>{article.readingTime} minute read · {published}</p>
          </Tile>
          <Tile className="article-aside__tile">
            <p className="section-label">KmerHosting</p>
            <h2>Need service-specific help?</h2>
            <p>Use the current KmerHosting service pages for product details, pricing and support scope.</p>
            <Button kind="ghost" href="https://kmerhosting.com/support" renderIcon={Launch}>Support options</Button>
          </Tile>
        </Column>
      </Grid>

      {related.length > 0 ? (
        <section className="related-section" aria-labelledby="related-heading">
          <Grid>
            <Column sm={4} md={8} lg={4}>
              <div className="section-intro">
                <p className="section-label">Related</p>
                <h2 id="related-heading">Continue reading</h2>
              </div>
            </Column>
            <Column sm={4} md={8} lg={12}>
              <Grid narrow className="related-grid">
                {related.map((item) => (
                  <Column sm={4} md={4} lg={8} key={item.slug}>
                    <ArticleCard article={item} />
                  </Column>
                ))}
              </Grid>
            </Column>
          </Grid>
        </section>
      ) : null}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </article>
  );
}
