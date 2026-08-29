import { ClickableTile, Tag } from '@carbon/react';
import type { Article } from '@/lib/strapi';

function publishedLabel(value: string | null | undefined) {
  if (!value) return 'New';
  return new Date(value).toLocaleDateString('en-US', { dateStyle: 'medium' });
}

export default function ArticleCard({ article, featured = false }: { article: Article; featured?: boolean }) {
  return (
    <ClickableTile
      href={`/articles/${article.slug}`}
      className={featured ? 'blog-article-tile blog-article-tile--featured' : 'blog-article-tile'}
    >
      <div className="blog-article-tile__topline">
        <Tag type="blue" size="sm">{article.category}</Tag>
        <span>{publishedLabel(article.publishedAt)}</span>
      </div>
      <h2>{article.title}</h2>
      <p>{article.excerpt}</p>
      <div className="blog-article-meta">
        <span>{article.author}</span>
        <span>{article.readingTime} min read</span>
      </div>
    </ClickableTile>
  );
}
