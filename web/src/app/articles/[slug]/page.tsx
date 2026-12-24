import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from '@carbon/icons-react';
import { Column, Grid, Tag } from '@carbon/react';
import { articleHeadings } from '@/components/ArticleBlocks';
import ArticleBody from '@/components/ArticleBody';
import ArticleBreadcrumb from '@/components/ArticleBreadcrumb';
import ArticleCard from '@/components/ArticleCard';
import ArticleService from '@/components/ArticleService';
import ArticleToc, { ArticleTocCompact } from '@/components/ArticleToc';
import { SITE } from '@/lib/site';
import { getArticle, getArticles, type Article } from '@/lib/strapi';
import '@/styles/article.css';

/** The public API also returns the last change, which the shared type does not list. */
function modifiedAt(article: Article) {
  return (article as Article & { updatedAt?: string }).updatedAt ?? article.publishedAt;
}

export async function generateStaticParams() {
  const articles = await getArticles().catch(() => []);
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return { title: 'Not Found', alternates: { canonical: null } };
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt;
  return {
    // Some SEO titles already end with the brand: do not add it twice.
    title: title.includes('KmerHosting') ? { absolute: title } : title,
    description,
    alternates: { canonical: `/blog/articles/${article.slug}` },
    openGraph: {
      type: 'article',
      siteName: 'KmerHosting Blog',
      title: article.title,
      description: article.excerpt,
      url: `/blog/articles/${article.slug}`,
      publishedTime: article.publishedAt,
      modifiedTime: modifiedAt(article),
      section: article.category,
    },
    twitter: { card: 'summary', title: article.title, description: article.excerpt },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [article, all] = await Promise.all([getArticle(slug), getArticles()]);
  if (!article) notFound();

  const others = all.filter((item) => item.slug !== article.slug);
  const sameCategory = others.filter((item) => item.category === article.category);
  const related = [...sameCategory, ...others.filter((item) => item.category !== article.category)].slice(0, 3);
  const content = Array.isArray(article.content) ? article.content : [];
  const headings = [...articleHeadings(content).values()].filter((heading) => heading.level <= 3);
  const showToc = headings.length >= 3;
  const url = `${SITE}/articles/${article.slug}`;
  const topic = `/?topic=${encodeURIComponent(article.category)}`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.excerpt,
      articleSection: article.category,
      inLanguage: 'en',
      datePublished: article.publishedAt,
      dateModified: modifiedAt(article),
      author: { '@type': 'Organization', name: article.author, url: `${SITE}/about` },
      publisher: { '@type': 'Organization', '@id': 'https://kmerhosting.com/#organization', name: 'KmerHosting', url: 'https://kmerhosting.com/' },
      mainEntityOfPage: url,
      url,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
        { '@type': 'ListItem', position: 2, name: article.category, item: `${SITE}${topic.slice(1)}` },
        { '@type': 'ListItem', position: 3, name: article.title, item: url },
      ],
    },
  ];

  return (
    <article className="kh-article" aria-labelledby="article-title">
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <ArticleBreadcrumb
            items={[{ label: 'Home', href: '/' }, { label: article.category, href: topic }]}
            current={article.title}
          />
        </Column>
        <Column sm={4} md={8} lg={10}>
          <header className="kh-article__header">
            <Tag type="blue" size="sm">{article.category}</Tag>
            <h1 id="article-title">{article.title}</h1>
            <p className="kh-article__excerpt">{article.excerpt}</p>
            <dl className="kh-article__meta">
              <div><dt>Author</dt><dd>{article.author}</dd></div>
              {article.publishedAt ? (
                <div>
                  <dt>Published</dt>
                  <dd>
                    <time dateTime={article.publishedAt}>
                      {new Date(article.publishedAt).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' })}
                    </time>
                  </dd>
                </div>
              ) : null}
              <div><dt>Reading time</dt><dd>{article.readingTime} min read</dd></div>
            </dl>
          </header>
          {showToc ? <ArticleTocCompact headings={headings} /> : null}
          <ArticleBody blocks={content} />
        </Column>
        <Column sm={4} md={8} lg={{ span: 5, offset: 11 }}>
          <div className="kh-article__aside">
            {showToc ? <ArticleToc headings={headings} /> : null}
            <ArticleService category={article.category} />
          </div>
        </Column>
        {related.length > 0 ? (
          <Column sm={4} md={8} lg={16}>
            <section className="kh-article-related" aria-labelledby="related-heading">
              <div className="kh-article-related__head">
                <h2 id="related-heading">{sameCategory.length ? 'Related articles' : 'More articles'}</h2>
                <Link href="/guides">All guides<ChevronRight size={16} aria-hidden="true" /></Link>
              </div>
              <ul>
                {related.map((item) => <li key={item.slug}><ArticleCard heading="h3" article={item} /></li>)}
              </ul>
            </section>
          </Column>
        ) : null}
      </Grid>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </article>
  );
}
