import type { Metadata } from 'next';
import ArticleCard from '@/components/ArticleCard';
import { shareMetadata } from '@/lib/share';
import { getArticles, getPageTexts, sectionOf, type Section } from '@/lib/strapi';

const KEYS = {
  News: { title: 'newsTitle', intro: 'newsIntro', path: '/blog/news' },
  Guides: { title: 'guidesTitle', intro: 'guidesIntro', path: '/blog/guides' },
  Stories: { title: 'storiesTitle', intro: 'storiesIntro', path: '/blog/stories' },
} as const;

export async function sectionMetadata(section: Section): Promise<Metadata> {
  const texts = await getPageTexts();
  const { title, intro, path } = KEYS[section];
  return {
    title: texts[title],
    description: texts[intro],
    alternates: { canonical: path },
    ...shareMetadata({ name: path.slice('/blog/'.length), title: `${texts[title]} | KmerHosting Blog`, description: texts[intro], path: path.slice('/blog'.length) }),
  };
}

/** News, Guides and Stories: big title, the newest article in large, then the others. */
export default async function SectionPage({ section }: { section: Section }) {
  const [all, texts] = await Promise.all([getArticles(), getPageTexts()]);
  const [first, ...rest] = all.filter((article) => sectionOf(article) === section);
  return (
    <section className="np-page" aria-labelledby="section-title">
      <header className="np-masthead">
        <h1 id="section-title">{texts[KEYS[section].title]}</h1>
        <p>{texts[KEYS[section].intro]}</p>
      </header>
      {first ? <ArticleCard article={first} shape="wide" heading="h2" /> : <p className="np-empty">No articles yet.</p>}
      {rest.length ? (
        <ul className={rest.length < 3 ? 'np-grid np-grid--ruled np-grid--few' : 'np-grid np-grid--ruled'}>
          {rest.map((article) => <li key={article.slug}><ArticleCard article={article} shape={rest.length === 1 ? 'wide' : 'card'} heading="h2" /></li>)}
        </ul>
      ) : null}
    </section>
  );
}
