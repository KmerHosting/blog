import Link from 'next/link';
import { ArticleDate, articlePath } from '@/components/ArticleCard';
import HomeFeaturedClient from '@/components/HomeFeaturedClient';
import Photo from '@/components/Photo';
import type { Locale } from '@/lib/i18n';
import { hasCover, mediaUrl } from '@/lib/media';
import { format, messages } from '@/lib/messages';
import { localeOf, sectionOf, type ListedArticle } from '@/lib/strapi';
import { control } from '@/lib/tracking';

const SECTION_KEY = { News: 'news', Guides: 'guides', Stories: 'stories' } as const;

/** Address and language of the link to an article; an article in another language is marked. */
function linkTo(article: ListedArticle, locale: Locale) {
  const own = localeOf(article);
  const other = own !== locale;
  return {
    link: { prefetch: false as const, href: articlePath(article), hrefLang: other ? own : undefined },
    text: { lang: other ? own : undefined, dir: other ? ('ltr' as const) : undefined },
    mark: other ? <abbr className="np-lang" title={messages(locale).inEnglish} lang={locale}>{own.toUpperCase()}</abbr> : null,
  };
}

/** The large article in the middle. On phones and tablets its title is on the picture. Without a
 *  picture, its title and summary take the whole place, as tall as the other articles. */
function Slide({ article, locale, first }: { article: ListedArticle; locale: Locale; first: boolean }) {
  const { link, text, mark } = linkTo(article, locale);
  const photo = hasCover(article);
  // Without its own picture for a small screen, the wide one is shown whole, at the top.
  const names = ['np-slide'];
  if (!photo) names.push('np-slide--plain');
  if (photo && !mediaUrl(article.coverTablet?.url)) names.push('np-slide--no-tablet');
  if (photo && !mediaUrl(article.coverMobile?.url)) names.push('np-slide--no-mobile');
  return (
    <Link {...link} className={names.join(' ')} {...control('article.open', 'hero')}>
      {photo ? (
        <span className="np-slide__photo">
          <Photo image={article.cover} tablet={article.coverTablet} mobile={article.coverMobile} sizes="(min-width: 84rem) 43rem, (min-width: 66rem) 52vw, 100vw" priority={first} decorative />
        </span>
      ) : null}
      <span className="np-slide__text" {...text}>
        <span className="np-slide__meta"><span className="np-kind" lang={locale}>{messages(locale)[SECTION_KEY[sectionOf(article)]]}</span><ArticleDate article={article} locale={locale} /></span>
        <h2 className="np-slide__title">{mark}{article.title}</h2>
        {photo ? null : <span className="np-slide__excerpt">{article.excerpt}</span>}
      </span>
    </Link>
  );
}

/** A small article beside the large one. */
function Side({ article, locale }: { article: ListedArticle; locale: Locale }) {
  const { link, text, mark } = linkTo(article, locale);
  const t = messages(locale);
  return (
    <Link {...link} className={hasCover(article) ? 'np-side' : 'np-side np-side--plain'} {...control('article.open', 'top')}>
      {hasCover(article) ? <span className="np-side__photo"><Photo image={article.cover} sizes="(min-width: 66rem) 17rem, (min-width: 42rem) 25vw, 50vw" decorative /></span> : null}
      <span className="np-side__title" {...text}>{mark}{article.title}</span>
      {hasCover(article) ? null : <span className="np-side__excerpt" {...text}>{article.excerpt}</span>}
      <span className="np-side__meta"><span className="np-kind">{t[SECTION_KEY[sectionOf(article)]]}</span><span className="np-date">{format(t.minRead, { n: article.readingTime })}</span></span>
    </Link>
  );
}

/** Same shape as Side, without picture nor link: it only keeps the height of a long title. */
const SideSize = ({ article }: { article: ListedArticle }) => (
  <span className={hasCover(article) ? 'np-side' : 'np-side np-side--plain'}>
    {hasCover(article) ? <span className="np-side__photo" /> : null}
    <span className="np-side__title">{article.title}</span>
    {hasCover(article) ? null : <span className="np-side__excerpt">{article.excerpt}</span>}
    <span className="np-side__meta">&nbsp;</span>
  </span>
);

/** Top of the home page: a large article that moves on by itself, the next four on both sides. */
export function HomeFeatured({ articles, locale }: { articles: ListedArticle[]; locale: Locale }) {
  if (!articles.length) return null;
  const key = (article: ListedArticle) => `${localeOf(article)}/${article.slug}`;
  const byLength = [...articles].sort((a, b) => b.title.length - a.title.length);
  const longest = [...byLength.filter(hasCover).slice(0, 2), ...byLength.filter((article) => !hasCover(article)).slice(0, 2)];
  return (
    <HomeFeaturedClient
      ids={articles.map(key)}
      slides={articles.map((article, index) => <Slide key={key(article)} article={article} locale={locale} first={index === 0} />)}
      sides={Object.fromEntries(articles.map((article) => [key(article), <Side key={key(article)} article={article} locale={locale} />]))}
      sizers={longest.map((article) => <SideSize key={key(article)} article={article} />)}
    />
  );
}
