import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
import { getArticles } from '@/lib/strapi';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await getArticles().catch(() => []);
  const newest = articles[0]?.publishedAt ? new Date(articles[0].publishedAt) : undefined;
  return [
    { url: SITE, lastModified: newest, changeFrequency: 'weekly', priority: 1 },
    ...['news', 'guides', 'stories', 'about'].map((page) => ({ url: `${SITE}/${page}`, changeFrequency: 'weekly' as const, priority: 0.6 })),
    ...articles.map((article) => ({
      url: `${SITE}/articles/${article.slug}`,
      lastModified: new Date(article.updatedAt ?? article.publishedAt ?? Date.now()),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
