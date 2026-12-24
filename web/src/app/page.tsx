import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from '@carbon/icons-react';
import ArticleCard, { ArticleDate } from '@/components/ArticleCard';
import Photo from '@/components/Photo';
import { shareMetadata } from '@/lib/share';
import { getArticles, getPageTexts, sectionOf, type Article, type Section } from '@/lib/strapi';

export async function generateMetadata(): Promise<Metadata> {
  const { homeTitle, homeIntro } = await getPageTexts();
  return {
    title: { absolute: `${homeTitle} | Hosting and server guides` },
    description: homeIntro,
    alternates: { canonical: '/blog' },
    ...shareMetadata({ name: 'home', title: homeTitle, description: homeIntro, path: '' }),
  };
}

function Lead({ article }: { article: Article }) {
  return (
    <Link prefetch={false} href={`/articles/${article.slug}`} className={article.cover?.url ? 'np-hero np-hero--home' : 'np-hero np-hero--home np-hero--plain'}>
      <Photo image={article.cover} sizes="100vw" priority decorative />
      <span className="np-hero__text">
        <h2 className="np-hero__title">{article.title}</h2>
        <span className="np-hero__excerpt">{article.excerpt}</span>
        <ArticleDate article={article} />
      </span>
    </Link>
  );
}

function Strip({ title, href, articles }: { title: string; href: string; articles: Article[] }) {
  if (!articles.length) return null;
  const id = `strip-${href.slice(1)}`;
  return (
    <section className="np-strip" aria-labelledby={id}>
      <div className="np-strip__head">
        <h2 id={id}>{title}</h2>
        <Link prefetch={false} href={href} aria-label={`See all: ${title}`}>See all<ChevronRight size={16} aria-hidden="true" /></Link>
      </div>
      <ul className={articles.length < 3 ? 'np-grid np-grid--few' : 'np-grid'}>
        {articles.map((article) => <li key={article.slug}><ArticleCard article={article} shape={articles.length === 1 ? 'wide' : 'card'} /></li>)}
      </ul>
    </section>
  );
}

export default async function Home() {
  const [articles, texts] = await Promise.all([getArticles(), getPageTexts()]);
  // The article marked "featured" in the CMS opens the page; without one, the newest does.
  const lead = articles.find((article) => article.featured) ?? articles[0];
  const others = articles.filter((article) => article !== lead);
  const latest = others.slice(0, 5);
  const more = (section: Section) => others.filter((article) => sectionOf(article) === section && !latest.includes(article)).slice(0, 3);

  return (
    <>
      <header className="np-masthead np-masthead--home">
        <h1>{texts.homeTitle}</h1>
        <p>{texts.homeIntro}</p>
      </header>
      {lead ? <Lead article={lead} /> : <p className="np-empty np-page">No articles yet.</p>}
      <div className="np-page">
        {latest.length ? (
          <section className="np-latest" aria-label="Latest">
            <ArticleCard article={latest[0]} heading="h2" />
            {latest.length > 1 ? (
              <ul className="np-list">
                {latest.slice(1).map((article) => <li key={article.slug}><ArticleCard article={article} shape="row" heading="h2" /></li>)}
              </ul>
            ) : null}
          </section>
        ) : null}
        <Strip title={texts.newsTitle} href="/news" articles={more('News')} />
        <Strip title={texts.guidesTitle} href="/guides" articles={more('Guides')} />
        <Strip title={texts.storiesTitle} href="/stories" articles={more('Stories')} />
      </div>
    </>
  );
}
