import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from '@carbon/icons-react';
import ArticleCard, { ArticleDate, articlePath } from '@/components/ArticleCard';
import Photo from '@/components/Photo';
import type { Locale } from '@/lib/i18n';
import { format, messages } from '@/lib/messages';
import { pageAlternates } from '@/lib/seo';
import { shareMetadata } from '@/lib/share';
import { blogPath } from '@/lib/site';
import { getListing, getPageTexts, localeOf, sectionOf, type Article, type Section } from '@/lib/strapi';

export async function homeMetadata(locale: Locale): Promise<Metadata> {
  const { homeTitle, homeIntro } = await getPageTexts(locale);
  return {
    title: { absolute: `${homeTitle} | ${messages(locale).siteTitle}` },
    description: homeIntro,
    alternates: await pageAlternates(locale, '/'),
    ...shareMetadata({ name: 'home', title: homeTitle, description: homeIntro, path: '', locale }),
  };
}

function Lead({ article, locale }: { article: Article; locale: Locale }) {
  const other = localeOf(article) !== locale;
  return (
    <Link prefetch={false} href={articlePath(article)} className={article.cover?.url ? 'np-hero np-hero--home' : 'np-hero np-hero--home np-hero--plain'}>
      <Photo image={article.cover} sizes="100vw" priority decorative />
      <span className="np-hero__text" lang={other ? localeOf(article) : undefined} dir={other ? 'ltr' : undefined}>
        <h2 className="np-hero__title">{article.title}</h2>
        <span className="np-hero__excerpt">{article.excerpt}</span>
        <ArticleDate article={article} locale={locale} />
      </span>
    </Link>
  );
}

function Strip({ title, href, articles, locale }: { title: string; href: string; articles: Article[]; locale: Locale }) {
  if (!articles.length) return null;
  const id = `strip-${href.slice(1)}`;
  const t = messages(locale);
  return (
    <section className="np-strip" aria-labelledby={id}>
      <div className="np-strip__head">
        <h2 id={id}>{title}</h2>
        <Link prefetch={false} href={blogPath(locale, href)} aria-label={format(t.seeAllOf, { title })}>{t.seeAll}<ChevronRight size={16} aria-hidden="true" /></Link>
      </div>
      <ul className={articles.length < 3 ? 'np-grid np-grid--few' : 'np-grid'}>
        {articles.map((article) => <li key={article.slug}><ArticleCard article={article} locale={locale} shape={articles.length === 1 ? 'wide' : 'card'} /></li>)}
      </ul>
    </section>
  );
}

export default async function HomeView({ locale }: { locale: Locale }) {
  const [articles, texts] = await Promise.all([getListing(locale), getPageTexts(locale)]);
  const t = messages(locale);
  // The article marked "featured" in the CMS opens the page; without one, the newest does.
  // In a translated blog, a translated article goes first.
  const own = articles.filter((article) => localeOf(article) === locale);
  const lead = own.find((article) => article.featured) ?? own[0] ?? articles[0];
  const others = articles.filter((article) => article !== lead);
  const latest = others.slice(0, 5);
  const more = (section: Section) => others.filter((article) => sectionOf(article) === section && !latest.includes(article)).slice(0, 3);

  return (
    <>
      <header className="np-masthead np-masthead--home">
        <h1>{texts.homeTitle}</h1>
        <p>{texts.homeIntro}</p>
      </header>
      {lead ? <Lead article={lead} locale={locale} /> : <p className="np-empty np-page">{t.noArticles}</p>}
      <div className="np-page">
        {latest.length ? (
          <section className="np-latest" aria-label={t.latest}>
            <ArticleCard article={latest[0]} locale={locale} heading="h2" />
            {latest.length > 1 ? (
              <ul className="np-list">
                {latest.slice(1).map((article) => <li key={article.slug}><ArticleCard article={article} locale={locale} shape="row" heading="h2" /></li>)}
              </ul>
            ) : null}
          </section>
        ) : null}
        <Strip title={texts.newsTitle} href="/news" articles={more('News')} locale={locale} />
        <Strip title={texts.guidesTitle} href="/guides" articles={more('Guides')} locale={locale} />
        <Strip title={texts.storiesTitle} href="/stories" articles={more('Stories')} locale={locale} />
      </div>
    </>
  );
}
