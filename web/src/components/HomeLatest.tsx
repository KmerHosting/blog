import ArticleCard, { ArticleDate } from '@/components/ArticleCard';
import HomeLatestClient from '@/components/HomeLatestClient';
import type { Locale } from '@/lib/i18n';
import { messages } from '@/lib/messages';
import { localeOf, type Article } from '@/lib/strapi';

/** Same text as a card, without picture nor link: it only keeps the height of a long article. */
const Size = ({ article, locale, row = false }: { article: Article; locale: Locale; row?: boolean }) => (
  <span className={`np-card np-card--${row ? 'row' : 'card'}`}>
    <span className="np-card__photo" />
    <span className="np-card__text">
      <span className="np-card__title">{article.title}</span>
      {row ? null : <span className="np-card__excerpt">{article.excerpt}</span>}
      <ArticleDate article={article} locale={locale} />
    </span>
  </span>
);

/** The newest articles: one in large, the others in a list. Each one takes the large place in turn. */
export function HomeLatest({ articles, locale }: { articles: Article[]; locale: Locale }) {
  if (!articles.length) return null;
  const key = (article: Article) => `${localeOf(article)}/${article.slug}`;
  const longest = [...articles].sort((a, b) => b.title.length - a.title.length).slice(0, 2);
  return (
    <HomeLatestClient
      label={messages(locale).latest}
      ids={articles.map(key)}
      cards={Object.fromEntries(articles.map((article) => [key(article), <ArticleCard key={key(article)} article={article} locale={locale} heading="h2" />]))}
      rows={Object.fromEntries(articles.map((article) => [key(article), <ArticleCard key={key(article)} article={article} locale={locale} shape="row" heading="h2" />]))}
      cardSizers={articles.map((article) => <Size key={key(article)} article={article} locale={locale} />)}
      rowSizers={longest.map((article) => <Size key={key(article)} article={article} locale={locale} row />)}
    />
  );
}
