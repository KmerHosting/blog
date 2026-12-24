import { ClickableTile, Tag } from '@carbon/react';
import { at } from '@/lib/site';
import type { Article } from '@/lib/strapi';

function publishedLabel(value: string | null | undefined) {
  if (!value) return 'New';
  return new Date(value).toLocaleDateString('en-US', { dateStyle: 'medium' });
}

type ArticleCardProps = {
  article: Article;
  featured?: boolean;
  /** Heading level of the title: h3 when the card sits under a section title. */
  heading?: 'h2' | 'h3';
};

export default function ArticleCard({ article, featured = false, heading: Heading = 'h2' }: ArticleCardProps) {
  return (
    <ClickableTile
      href={at(`/articles/${article.slug}`)}
      className={featured ? 'article-card article-card--featured' : 'article-card'}
    >
      <div className="article-card__top">
        <Tag type="blue" size="sm">{article.category}</Tag>
        <span>{publishedLabel(article.publishedAt)}</span>
      </div>
      <Heading className="article-card__title">{article.title}</Heading>
      <p className="article-card__excerpt">{article.excerpt}</p>
      <div className="article-card__meta">
        <span>{article.author}</span>
        <span>{article.readingTime} min read</span>
      </div>
    </ClickableTile>
  );
}
