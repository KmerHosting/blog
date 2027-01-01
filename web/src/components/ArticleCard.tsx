import Link from 'next/link';
import Photo from '@/components/Photo';
import type { Locale } from '@/lib/i18n';
import { hasCover } from '@/lib/media';
import { format, messages } from '@/lib/messages';
import { blogPath } from '@/lib/site';
import { localeOf, type ListedArticle } from '@/lib/strapi';
import { control } from '@/lib/tracking';

/** First publication of an article, and its last real update when there is one. */
export function articleDates(article: ListedArticle) {
  const published = article.publishedOn ?? article.createdAt?.slice(0, 10) ?? article.publishedAt?.slice(0, 10);
  const updated = article.updatedOn && article.updatedOn !== published ? article.updatedOn : undefined;
  return { published, updated };
}

/** Date and reading time, in the language of the page. `full` names the publication and the update. */
export function ArticleDate({ article, locale, full = false }: { article: ListedArticle; locale: Locale; full?: boolean }) {
  const { published, updated } = articleDates(article);
  const day = (value: string) => new Date(value).toLocaleDateString(locale, { dateStyle: 'long', timeZone: 'UTC' });
  const time = (value: string, text: string) => {
    const [before, after] = text.split('{date}');
    return (
      <span>
        {before}
        <time dateTime={value}>{day(value)}</time>
        {after}
      </span>
    );
  };
  const t = messages(locale);
  return (
    <span className="np-date">
      {published ? time(published, full ? t.published : '{date}') : null}
      {full && updated ? time(updated, t.updated) : null}
      <span>{format(t.minRead, { n: article.readingTime })}</span>
    </span>
  );
}

/** Address of an article in its own language. */
export const articlePath = (article: ListedArticle) => blogPath(localeOf(article), `/articles/${article.slug}`);

type ArticleCardProps = {
  article: ListedArticle;
  /** Language of the page that shows the card. An article in another language (English) is marked. */
  locale: Locale;
  /** card: picture on top. wide: picture beside a bigger title. row: small picture and title only.
   *  small: the same for a narrow column, with the reading time only.
   *  An article without a picture shows its title and summary alone, in every shape. */
  shape?: 'card' | 'wide' | 'row' | 'small';
  heading?: 'h2' | 'h3';
};

const SIZES = {
  card: '(min-width: 66rem) 30vw, (min-width: 42rem) 50vw, 100vw',
  wide: '(min-width: 66rem) 55vw, 100vw',
  row: '10rem',
  small: '6rem',
};

const PLACE = { card: 'card', wide: 'card', row: 'list', small: 'sidebar' } as const;

export default function ArticleCard({ article, locale, shape = 'card', heading: Heading = 'h3' }: ArticleCardProps) {
  const own = localeOf(article);
  const other = own !== locale;
  const t = messages(locale);
  const photo = hasCover(article);
  return (
    <Link prefetch={false} href={articlePath(article)} className={`np-card np-card--${shape}${photo ? '' : ' np-card--plain'}`} hrefLang={other ? own : undefined} {...control('article.open', PLACE[shape])}>
      {photo ? <span className="np-card__photo"><Photo image={article.cover} sizes={SIZES[shape]} decorative /></span> : null}
      <span className="np-card__text" lang={other ? own : undefined} dir={other ? 'ltr' : undefined}>
        <Heading className="np-card__title">
          {other ? <abbr className="np-lang" title={t.inEnglish} lang={locale}>{own.toUpperCase()}</abbr> : null}
          {article.title}
        </Heading>
        {shape === 'row' || shape === 'small' ? null : <span className="np-card__excerpt">{article.excerpt}</span>}
        {shape === 'small' ? <span className="np-date">{format(t.minRead, { n: article.readingTime })}</span> : <ArticleDate article={article} locale={locale} />}
      </span>
    </Link>
  );
}
