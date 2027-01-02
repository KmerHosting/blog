import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import { articleHeadings } from '@/components/ArticleBlocks';
import ArticleBody from '@/components/ArticleBody';
import ArticleCard, { ArticleDate, articleDates } from '@/components/ArticleCard';
import ArticleTocCompact, { ArticleOutline } from '@/components/ArticleToc';
import FollowLinks from '@/components/FollowLinks';
import Photo from '@/components/Photo';
import PreviewBanner from '@/components/PreviewBanner';
import ShareLinks from '@/components/ShareLinks';
import { articleKey } from '@/lib/article-key';
import { NATIVE_NAMES, type Locale } from '@/lib/i18n';
import { coverText, hasCover, mediaUrl } from '@/lib/media';
import { format, messages } from '@/lib/messages';
import { articleAlternates } from '@/lib/seo';
import { shareImage, shareMetadata } from '@/lib/share';
import { blogPath, blogUrl } from '@/lib/site';
import { getArticle, getListing, sectionOf, type ListedArticle } from '@/lib/strapi';
import { control } from '@/lib/tracking';
import '@/styles/article.css';

const SECTION_KEY = { News: 'news', Guides: 'guides', Stories: 'stories' } as const;

export async function articleMetadata(locale: Locale, slug: string): Promise<Metadata> {
  const article = await getArticle(locale, slug);
  if (!article) return { title: messages(locale).notFound, alternates: { canonical: null } };
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt;
  return {
    // Some SEO titles already end with the brand: do not add it twice. A long one goes without it,
    // so that search results do not cut it.
    title: title.includes('KmerHosting') || `${title} | ${messages(locale).siteTitle}`.length > 65 ? { absolute: title } : title,
    description,
    alternates: articleAlternates(locale, article.slug, article.versions),
    ...shareMetadata({
      name: article.slug,
      title: article.title,
      description: article.excerpt,
      path: `/articles/${article.slug}`,
      locale,
      version: article.updatedAt ?? article.publishedAt,
      article: { publishedTime: articleDates(article).published, modifiedTime: articleDates(article).updated ?? articleDates(article).published, section: messages(locale)[SECTION_KEY[sectionOf(article)]] },
    }),
  };
}

export default async function ArticleView({ locale, slug }: { locale: Locale; slug: string }) {
  const [article, all, preview] = await Promise.all([getArticle(locale, slug), getListing(locale), draftMode()]);
  if (!article) notFound();
  const t = messages(locale);

  const others = all.filter((item) => item.documentId !== article.documentId);
  // Same subject first, then the same section, then the newest.
  const score = (item: ListedArticle) => (item.category === article.category ? 2 : 0) + (sectionOf(item) === sectionOf(article) ? 1 : 0);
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

  // The top follows the shape of the picture made for each screen.
  const hero = !hasCover(article) ? 'np-hero np-hero--plain'
    : ['np-hero', mediaUrl(article.coverTablet?.url) && 'np-hero--tablet', mediaUrl(article.coverMobile?.url) && 'np-hero--mobile'].filter(Boolean).join(' ');

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.excerpt,
      image: shareImage(article.slug, article.updatedAt ?? article.publishedAt, locale),
      articleSection: sectionName,
      inLanguage: locale,
      datePublished: articleDates(article).published,
      dateModified: articleDates(article).updated ?? articleDates(article).published,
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

  return (
    <article className="kh-article" aria-labelledby="article-title" data-kh-article={articleKey(article)}>
      <header className={hero}>
        <Photo image={article.cover} tablet={article.coverTablet} mobile={article.coverMobile} sizes="100vw" priority {...coverText(article, locale)} />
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
              <ArticleDate article={article} locale={locale} full />
            </div>
            <ShareLinks title={article.title} url={url} />
          </div>
          {translations.length ? (
            <p className="np-versions">
              {t.readIn}{' '}
              {translations.map((version, index) => (
                <span key={version.locale}>
                  {index ? ' · ' : null}
                  <a href={blogPath(version.locale, `/articles/${version.slug}`)} hrefLang={version.locale} lang={version.locale} {...control('article.language', 'top')}>{NATIVE_NAMES[version.locale]}</a>
                </span>
              ))}
            </p>
          ) : null}
          {outline.length ? <ArticleTocCompact headings={outline} /> : null}
          <ArticleBody blocks={content} locale={locale} />
          <FollowLinks text={t.followUs} />
          <ShareLinks title={article.title} url={url} end />
        </div>
        {hasAside ? (
          <aside className="np-aside" data-kh-zone="article.aside" aria-label={t.besideArticle}>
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
        <section className={next.length ? 'np-page np-strip' : 'np-page np-strip np-narrow-only'} aria-labelledby="related-heading" data-kh-zone="article.related">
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
