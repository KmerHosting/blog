import type { Metadata } from 'next';
import ArticleCarousel from '@/components/ArticleCarousel';
import { AutoplayProvider } from '@/components/Autoplay';
import { HomeFeatured } from '@/components/HomeFeatured';
import { HomeLatest } from '@/components/HomeLatest';
import ListData from '@/components/ListData';
import type { Locale } from '@/lib/i18n';
import { hasCover } from '@/lib/media';
import { messages } from '@/lib/messages';
import { pageAlternates } from '@/lib/seo';
import { shareMetadata } from '@/lib/share';
import { blogPath } from '@/lib/site';
import { getListing, getPageTexts, localeOf, sectionOf, type Section } from '@/lib/strapi';

export async function homeMetadata(locale: Locale): Promise<Metadata> {
  const { homeTitle, homeIntro } = await getPageTexts(locale);
  return {
    title: { absolute: `${homeTitle} | ${messages(locale).siteTitle}` },
    description: homeIntro,
    alternates: await pageAlternates(locale, '/'),
    ...shareMetadata({ name: 'home', title: homeTitle, description: homeIntro, path: '', locale }),
  };
}

const LATEST = 5;
/** The large article and the four around it need five; eight give them time to change. */
const FEATURED = { least: 5, most: 8 };
const PER_SECTION = 9;

export default async function HomeView({ locale }: { locale: Locale }) {
  const [articles, texts] = await Promise.all([getListing(locale), getPageTexts(locale)]);
  // The article marked "featured" in the CMS opens the page. In a translated blog, a translated one goes first.
  const lead = articles.find((article) => article.featured && localeOf(article) === locale);
  const others = articles.filter((article) => article !== lead);
  const newest = others.slice(0, LATEST);
  // The top is made for pictures: articles without one come last there.
  const older = others.slice(LATEST);
  const featured = [...(lead ? [lead] : []), ...older.filter(hasCover), ...older.filter((article) => !hasCover(article))].slice(0, FEATURED.most);
  if (featured.length < FEATURED.least) featured.push(...newest.slice(0, FEATURED.least - featured.length));
  // A young blog: when the top already shows everything, the newest articles are not repeated under it.
  const latest = newest.every((article) => featured.includes(article)) ? [] : newest;
  const more = (section: Section) => articles.filter((article) => sectionOf(article) === section && !latest.includes(article)).slice(0, PER_SECTION);

  return (
    <AutoplayProvider>
      <ListData locale={locale} path="/" name={texts.homeTitle} description={texts.homeIntro} articles={articles} />
      <div className="np-page">
        {/* The title stays for search engines and screen readers; the articles take its place. */}
        <h1 id="home-title" className="np-hidden">{texts.homeTitle}</h1>
        <p className="np-hidden">{texts.homeIntro}</p>
        {articles.length ? <HomeFeatured articles={featured} locale={locale} /> : <p className="np-empty">{messages(locale).noArticles}</p>}
        <HomeLatest articles={latest} locale={locale} />
        <ArticleCarousel id="strip-news" title={texts.newsTitle} href={blogPath(locale, '/news')} articles={more('News')} locale={locale} shape="wide" />
        <ArticleCarousel id="strip-guides" title={texts.guidesTitle} href={blogPath(locale, '/guides')} articles={more('Guides')} locale={locale} shape="card" />
        <ArticleCarousel id="strip-stories" title={texts.storiesTitle} href={blogPath(locale, '/stories')} articles={more('Stories')} locale={locale} shape="large" />
      </div>
    </AutoplayProvider>
  );
}
