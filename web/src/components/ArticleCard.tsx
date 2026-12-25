import Link from 'next/link';
import Photo from '@/components/Photo';
import { mediaUrl } from '@/lib/media';
import type { Article } from '@/lib/strapi';

export function ArticleDate({ article }: { article: Article }) {
  return (
    <span className="np-date">
      {article.publishedAt ? (
        <time dateTime={article.publishedAt}>
          {new Date(article.publishedAt).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })}
        </time>
      ) : null}
      <span>{article.readingTime} min read</span>
    </span>
  );
}

type ArticleCardProps = {
  article: Article;
  /** card: picture on top. wide: picture beside a bigger title. row: small picture and title only.
   *  small: the same for a narrow column, with the reading time only. */
  shape?: 'card' | 'wide' | 'row' | 'small';
  heading?: 'h2' | 'h3';
};

const SIZES = {
  card: '(min-width: 66rem) 30vw, (min-width: 42rem) 50vw, 100vw',
  wide: '(min-width: 66rem) 55vw, 100vw',
  row: '10rem',
  small: '6rem',
};

export default function ArticleCard({ article, shape = 'card', heading: Heading = 'h3' }: ArticleCardProps) {
  return (
    <Link prefetch={false} href={`/articles/${article.slug}`} className={`np-card np-card--${shape}`}>
      {mediaUrl(article.cover?.url) ? <span className="np-card__photo"><Photo image={article.cover} sizes={SIZES[shape]} decorative /></span> : null}
      <span className="np-card__text">
        <Heading className="np-card__title">{article.title}</Heading>
        {shape === 'row' || shape === 'small' ? null : <span className="np-card__excerpt">{article.excerpt}</span>}
        {shape === 'small' ? <span className="np-date">{article.readingTime} min read</span> : <ArticleDate article={article} />}
      </span>
    </Link>
  );
}
