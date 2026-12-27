import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import { articleHeadings } from '@/components/ArticleBlocks';
import ArticleBody from '@/components/ArticleBody';
import ArticleCard, { ArticleDate } from '@/components/ArticleCard';
import ArticleTocCompact, { ArticleOutline } from '@/components/ArticleToc';
import Photo from '@/components/Photo';
import PreviewBanner from '@/components/PreviewBanner';
import ShareLinks from '@/components/ShareLinks';
import { NATIVE_NAMES, type Locale } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import { format, messages } from '@/lib/messages';
import { articleAlternates } from '@/lib/seo';
import { shareImage, shareMetadata } from '@/lib/share';
import { blogPath, blogUrl, mainSite } from '@/lib/site';
import { getArticle, getListing, sectionOf, type Article } from '@/lib/strapi';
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

const SECTION_KEY = { News: 'news', Guides: 'guides', Stories: 'stories' } as const;

export async function articleMetadata(locale: Locale, slug: string): Promise<Metadata> {
  const article = await getArticle(locale, slug);
  if (!article) return { title: messages(locale).notFound, alternates: { canonical: null } };
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt;
  return {
    // Some SEO titles already end with the brand: do not add it twice.
    title: title.includes('KmerHosting') ? { absolute: title } : title,
    description,
    alternates: articleAlternates(locale, article.slug, article.versions),
    ...shareMetadata({
      name: article.slug,
      title: article.title,
      description: article.excerpt,
      path: `/articles/${article.slug}`,
      locale,
      version: article.updatedAt ?? article.publishedAt,
      article: { publishedTime: article.publishedAt, modifiedTime: article.updatedAt ?? article.publishedAt, section: messages(locale)[SECTION_KEY[sectionOf(article)]] },
    }),
  };
}

export default async function ArticleView({ locale, slug }: { locale: Locale; slug: string }) {
  const [article, all, preview] = await Promise.all([getArticle(locale, slug), getListing(locale), draftMode()]);
  if (!article) notFound();
  const t = messages(locale);

  const others = all.filter((item) => item.documentId !== article.documentId);
  // Same subject first, then the same section, then the newest.
  const score = (item: Article) => (item.category === article.category ? 2 : 0) + (sectionOf(item) === sectionOf(article) ? 1 : 0);
  const related = [...others].sort((a, b) => score(b) - score(a));
  // Computers: four beside the text, the next three under it. Smaller screens: the first three under it.
  const beside = related.slice(0, 4);
  const next = related.slice(4, 7);
  const content = Array.isArray(article.content) ? article.content : [];
  const headings = [...articleHeadings(content).values()].filter((heading) => heading.level === 2);
  const outline = headings.length >= 2 ? headings : [];
  const hasAside = outline.length > 0 || beside.length > 0;
  const url = blogUrl(locale, `/articles/${article.slug}`);
  const section = sectionOf(article);
  const sectionName = t[SECTION_KEY[section]];
  const translations = article.versions.filter((version) => version.locale !== locale);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.excerpt,
      image: shareImage(article.slug, article.updatedAt ?? article.publishedAt, locale),
      articleSection: sectionName,
      inLanguage: locale,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt ?? article.publishedAt,
      author: { '@type': 'Organization', name: article.author, url: blogUrl(locale, '/about') },
      publisher: { '@type': 'Organization', '@id': 'https://kmerhosting.com/#organization', name: 'KmerHosting', url: 'https://kmerhosting.com/' },
      mainEntityOfPage: url,
      url,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t.home, item: blogUrl(locale) },
        { '@type': 'ListItem', position: 2, name: sectionName, item: blogUrl(locale, `/${section.toLowerCase()}`) },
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
      <div className={hasAside ? 'np-article--aside' : undefined}>
        <div className="np-read">
          <div className="np-byline">
            <div>
              <p>{format(t.by, { author: article.author })}</p>
              <ArticleDate article={article} locale={locale} />
            </div>
            <ShareLinks title={article.title} url={url} />
          </div>
          {translations.length ? (
            <p className="np-versions">
              {t.readIn}{' '}
              {translations.map((version, index) => (
                <span key={version.locale}>
                  {index ? ' · ' : null}
                  <a href={blogPath(version.locale, `/articles/${version.slug}`)} hrefLang={version.locale} lang={version.locale}>{NATIVE_NAMES[version.locale]}</a>
                </span>
              ))}
            </p>
          ) : null}
          {outline.length ? <ArticleTocCompact headings={outline} /> : null}
          <ArticleBody blocks={content} />
          {service ? (
            <p className="np-service">
              {t.onKmerhosting} <a href={mainSite(locale, service.href)}>{service.name}</a>
            </p>
          ) : null}
          <ShareLinks title={article.title} url={url} end />
        </div>
        {hasAside ? (
          <aside className="np-aside" aria-label={t.besideArticle}>
            {outline.length ? <ArticleOutline headings={outline} /> : null}
            {beside.length ? (
              <section aria-labelledby="more-heading">
                <h2 id="more-heading">{t.moreArticles}</h2>
                <ul>{beside.map((item) => <li key={item.slug}><ArticleCard article={item} locale={locale} shape="small" /></li>)}</ul>
              </section>
            ) : null}
          </aside>
        ) : null}
      </div>
      {related.length ? (
        <section className={next.length ? 'np-page np-strip' : 'np-page np-strip np-narrow-only'} aria-labelledby="related-heading">
          <div className="np-strip__head"><h2 id="related-heading">{t.keepReading}</h2></div>
          <ul className="np-grid">
            {beside.slice(0, 3).map((item) => <li key={item.slug} className="np-narrow-only"><ArticleCard article={item} locale={locale} /></li>)}
            {next.map((item) => <li key={item.slug} className="np-wide-only"><ArticleCard article={item} locale={locale} /></li>)}
          </ul>
        </section>
      ) : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      {preview.isEnabled ? <PreviewBanner /> : null}
    </article>
  );
}
