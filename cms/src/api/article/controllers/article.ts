import { factories } from '@strapi/strapi';

const time = (article: object) => {
  const { publishedAt, createdAt } = article as { publishedAt?: string; createdAt?: string };
  return Date.parse(publishedAt ?? createdAt ?? '');
};

export default factories.createCoreController('api::article.article', ({ strapi }) => ({
  async publicList() {
    const articles = await strapi.documents('api::article.article').findMany({ status: 'published', limit: 100, populate: ['cover'] });
    articles.sort((a, b) => time(b) - time(a));
    return { data: articles, meta: { count: articles.length } };
  },
  async publicBySlug(ctx) {
    const article = await strapi.documents('api::article.article').findFirst({ status: 'published', filters: { slug: ctx.params.slug }, populate: ['cover'] });
    if (!article) return ctx.notFound('Article not found');
    return { data: article };
  },
}));
