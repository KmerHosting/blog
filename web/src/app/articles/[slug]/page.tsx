import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { articleHeadings } from '@/components/ArticleBlocks';
import ArticleBody from '@/components/ArticleBody';
import ArticleCard, { ArticleDate } from '@/components/ArticleCard';
import ArticleTocCompact from '@/components/ArticleToc';
import Photo from '@/components/Photo';
import { mediaSources, mediaUrl } from '@/lib/media';
import { SITE } from '@/lib/site';
import { getArticle, getArticles, sectionOf, type Article } from '@/lib/strapi';
import '@/styles/article.css';

const VPS = { name: 'VPS Hosting (LXC)', href: '/services/lxc-vps-hosting' };
const SERVICES: Record<string, { name: string; href: string }> = {
  Infrastructure: VPS,
  Performance: VPS,
  Security: VPS,
  DevOps: VPS,
  Databases: { name: 'Database Hosting', href: '/services/database-hosting' },
  Email: { name: 'Email Hosting', href: '/services/email-hosting' },
  Domains: { name: 'Domain Registration', href: '/services/domain-registration' },
};

/** Full address of the cover, about 1,600 pixels wide, for shared links and search engines. */
function shareImage(article: Article) {
  const sources = article.cover ? mediaSources(article.cover) : [];
  const url = (sources.find((source) => source.width >= 1200) ?? sources.at(-1))?.url;
  return url?.startsWith('/') ? `https://kmerhosting.com${url}` : url;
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
  const image = shareImage(article);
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
      modifiedTime: article.updatedAt ?? article.publishedAt,
      section: sectionOf(article),
      images: image ? [{ url: image, alt: article.cover?.alternativeText ?? '' }] : undefined,
    },
    twitter: { card: image ? 'summary_large_image' : 'summary', title: article.title, description: article.excerpt },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [article, all] = await Promise.all([getArticle(slug), getArticles()]);
  if (!article) notFound();

  const others = all.filter((item) => item.slug !== article.slug);
  // Same subject first, then the same section, then the newest.
  const score = (item: Article) => (item.category === article.category ? 2 : 0) + (sectionOf(item) === sectionOf(article) ? 1 : 0);
  const related = [...others].sort((a, b) => score(b) - score(a)).slice(0, 3);
  const content = Array.isArray(article.content) ? article.content : [];
  const headings = [...articleHeadings(content).values()].filter((heading) => heading.level === 2);
  const url = `${SITE}/articles/${article.slug}`;
  const section = sectionOf(article);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.excerpt,
      image: shareImage(article),
      articleSection: section,
      inLanguage: 'en',
      datePublished: article.publishedAt,
      dateModified: article.updatedAt ?? article.publishedAt,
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
        { '@type': 'ListItem', position: 2, name: section, item: `${SITE}/${section.toLowerCase()}` },
        { '@type': 'ListItem', position: 3, name: article.title, item: url },
      ],
    },
  ];

  const service = SERVICES[article.category];

  return (
    <article className="kh-article" aria-labelledby="article-title">
      <header className={mediaUrl(article.cover?.url) ? 'np-hero' : 'np-hero np-hero--plain'}>
        <Photo image={article.cover} sizes="100vw" priority />
        <div className="np-hero__text">
          <h1 id="article-title" className="np-hero__title">{article.title}</h1>
          <p className="np-hero__excerpt">{article.excerpt}</p>
        </div>
      </header>
      {article.coverCredit ? <p className="np-credit">{article.coverCredit}</p> : null}
      <div className="np-read">
        <div className="np-byline">
          <p>By {article.author}</p>
          <ArticleDate article={article} />
        </div>
        {headings.length >= 3 ? <ArticleTocCompact headings={headings} /> : null}
        <ArticleBody blocks={content} />
        {service ? (
          <p className="np-service">
            On KmerHosting: <a href={`https://kmerhosting.com${service.href}`}>{service.name}</a>
          </p>
        ) : null}
      </div>
      {related.length ? (
        <section className="np-page np-strip" aria-labelledby="related-heading">
          <div className="np-strip__head"><h2 id="related-heading">Keep reading</h2></div>
          <ul className="np-grid">
            {related.map((item) => <li key={item.slug}><ArticleCard article={item} /></li>)}
          </ul>
        </section>
      ) : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </article>
  );
}
