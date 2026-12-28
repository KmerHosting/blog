import type { Metadata } from 'next';
import ArticleCard from '@/components/ArticleCard';
import ListData from '@/components/ListData';
import type { Locale } from '@/lib/i18n';
import { messages } from '@/lib/messages';
import { pageAlternates } from '@/lib/seo';
import { shareMetadata } from '@/lib/share';
import { getListing, getPageTexts, sectionOf, type Section } from '@/lib/strapi';

const KEYS = {
  News: { title: 'newsTitle', intro: 'newsIntro', path: '/news' },
  Guides: { title: 'guidesTitle', intro: 'guidesIntro', path: '/guides' },
  Stories: { title: 'storiesTitle', intro: 'storiesIntro', path: '/stories' },
} as const;

export async function sectionMetadata(section: Section, locale: Locale): Promise<Metadata> {
  const texts = await getPageTexts(locale);
  const { title, intro, path } = KEYS[section];
  return {
    title: texts[title],
    description: texts[intro],
    alternates: await pageAlternates(locale, path),
    ...shareMetadata({ name: path.slice(1), title: `${texts[title]} | KmerHosting Blog`, description: texts[intro], path, locale }),
  };
}

/** News, Guides and Stories: big title, the newest article in large, then the others. */
export default async function SectionView({ section, locale }: { section: Section; locale: Locale }) {
  const [all, texts] = await Promise.all([getListing(locale), getPageTexts(locale)]);
  const [first, ...rest] = all.filter((article) => sectionOf(article) === section);
  return (
    <section className="np-page" aria-labelledby="section-title">
      <ListData locale={locale} path={KEYS[section].path} name={texts[KEYS[section].title]} description={texts[KEYS[section].intro]} articles={first ? [first, ...rest] : []} />
      <header className="np-masthead">
        <h1 id="section-title">{texts[KEYS[section].title]}</h1>
        <p>{texts[KEYS[section].intro]}</p>
      </header>
      {first ? <ArticleCard article={first} locale={locale} shape="wide" heading="h2" /> : <p className="np-empty">{messages(locale).noArticles}</p>}
      {rest.length ? (
        <ul className={rest.length < 3 ? 'np-grid np-grid--ruled np-grid--few' : 'np-grid np-grid--ruled'}>
          {rest.map((article) => <li key={article.slug}><ArticleCard article={article} locale={locale} shape={rest.length === 1 ? 'wide' : 'card'} heading="h2" /></li>)}
        </ul>
      ) : null}
    </section>
  );
}
