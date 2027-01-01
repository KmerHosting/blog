import ArticleCard, { ArticleDate } from '@/components/ArticleCard';
import HomeLatestClient from '@/components/HomeLatestClient';
import type { Locale } from '@/lib/i18n';
import { hasCover } from '@/lib/media';
import { messages } from '@/lib/messages';
import { localeOf, type ListedArticle } from '@/lib/strapi';

/** Same text as a card, without picture nor link: it only keeps the height of a long article
 *  (and of its picture, when it has one). */
const Size = ({ article, locale, row = false }: { article: ListedArticle; locale: Locale; row?: boolean }) => (
  <span className={`np-card np-card--${row ? 'row' : 'card'}${hasCover(article) ? '' : ' np-card--plain'}`}>
    {hasCover(article) ? <span className="np-card__photo" /> : null}
    <span className="np-card__text">
      <span className="np-card__title">{article.title}</span>
      {row ? null : <span className="np-card__excerpt">{article.excerpt}</span>}
      <ArticleDate article={article} locale={locale} />
    </span>
  </span>
);

/** The newest articles: one in large, the others in a list. Each one takes the large place in turn. */
export function HomeLatest({ articles, locale }: { articles: ListedArticle[]; locale: Locale }) {
  if (!articles.length) return null;
  const key = (article: ListedArticle) => `${localeOf(article)}/${article.slug}`;
  return (
    <HomeLatestClient
      label={messages(locale).latest}
      ids={articles.map(key)}
      cards={Object.fromEntries(articles.map((article) => [key(article), <ArticleCard key={key(article)} article={article} locale={locale} heading="h2" />]))}
      rows={Object.fromEntries(articles.map((article) => [key(article), <ArticleCard key={key(article)} article={article} locale={locale} shape="row" heading="h2" />]))}
      cardSizers={articles.map((article) => <Size key={key(article)} article={article} locale={locale} />)}
      rowSizers={articles.map((article) => <Size key={key(article)} article={article} locale={locale} row />)}
    />
  );
}
