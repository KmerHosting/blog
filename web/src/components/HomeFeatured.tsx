import Link from 'next/link';
import { ArticleDate, articlePath } from '@/components/ArticleCard';
import HomeFeaturedClient from '@/components/HomeFeaturedClient';
import Photo from '@/components/Photo';
import type { Locale } from '@/lib/i18n';
import { mediaUrl } from '@/lib/media';
import { format, messages } from '@/lib/messages';
import { localeOf, sectionOf, type Article } from '@/lib/strapi';

const SECTION_KEY = { News: 'news', Guides: 'guides', Stories: 'stories' } as const;

/** Address and language of the link to an article; an article in another language is marked. */
function linkTo(article: Article, locale: Locale) {
  const own = localeOf(article);
  const other = own !== locale;
  return {
    link: { prefetch: false as const, href: articlePath(article), hrefLang: other ? own : undefined },
    text: { lang: other ? own : undefined, dir: other ? ('ltr' as const) : undefined },
    mark: other ? <abbr className="np-lang" title={messages(locale).inEnglish} lang={locale}>{own.toUpperCase()}</abbr> : null,
  };
}

/** The large article in the middle. On phones and tablets its title is on the picture. */
function Slide({ article, locale, first }: { article: Article; locale: Locale; first: boolean }) {
  const { link, text, mark } = linkTo(article, locale);
  // Without its own picture for a small screen, the wide one is shown whole, at the top.
  const names = ['np-slide'];
  if (!mediaUrl(article.coverTablet?.url)) names.push('np-slide--no-tablet');
  if (!mediaUrl(article.coverMobile?.url)) names.push('np-slide--no-mobile');
  return (
    <Link {...link} className={names.join(' ')}>
      <span className="np-slide__photo">
        <Photo image={article.cover} tablet={article.coverTablet} mobile={article.coverMobile} sizes="(min-width: 84rem) 43rem, (min-width: 66rem) 52vw, 100vw" priority={first} decorative />
      </span>
      <span className="np-slide__text" {...text}>
        <span className="np-slide__meta"><span className="np-kind" lang={locale}>{messages(locale)[SECTION_KEY[sectionOf(article)]]}</span><ArticleDate article={article} locale={locale} /></span>
        <h2 className="np-slide__title">{mark}{article.title}</h2>
      </span>
    </Link>
  );
}

/** A small article beside the large one. */
function Side({ article, locale }: { article: Article; locale: Locale }) {
  const { link, text, mark } = linkTo(article, locale);
  const t = messages(locale);
  return (
    <Link {...link} className="np-side">
      <span className="np-side__photo"><Photo image={article.cover} sizes="(min-width: 66rem) 17rem, (min-width: 42rem) 25vw, 50vw" decorative /></span>
      <span className="np-side__title" {...text}>{mark}{article.title}</span>
      <span className="np-side__meta"><span className="np-kind">{t[SECTION_KEY[sectionOf(article)]]}</span><span className="np-date">{format(t.minRead, { n: article.readingTime })}</span></span>
    </Link>
  );
}

/** Same shape as Side, without picture nor link: it only keeps the height of a long title. */
const SideSize = ({ title }: { title: string }) => (
  <span className="np-side"><span className="np-side__photo" /><span className="np-side__title">{title}</span><span className="np-side__meta">&nbsp;</span></span>
);

/** Top of the home page: a large article that moves on by itself, the next four on both sides. */
export function HomeFeatured({ articles, locale }: { articles: Article[]; locale: Locale }) {
  if (!articles.length) return null;
  const key = (article: Article) => `${localeOf(article)}/${article.slug}`;
  const longest = [...articles].sort((a, b) => b.title.length - a.title.length).slice(0, 2);
  return (
    <HomeFeaturedClient
      ids={articles.map(key)}
      slides={articles.map((article, index) => <Slide key={key(article)} article={article} locale={locale} first={index === 0} />)}
      sides={Object.fromEntries(articles.map((article) => [key(article), <Side key={key(article)} article={article} locale={locale} />]))}
      sizers={longest.map((article) => <SideSize key={key(article)} title={article.title} />)}
    />
  );
}
