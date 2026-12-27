import { factories } from '@strapi/strapi';
import { blogLocale } from '../../../locales';

const ARTICLE = 'api::article.article';

const time = (article: object) => {
  const { publishedAt, createdAt } = article as { publishedAt?: string; createdAt?: string };
  return Date.parse(publishedAt ?? createdAt ?? '');
};

// Fields that only matter to the translation work stay out of the public answers.
const hide = <T extends object>(article: T) => {
  const { translationStatus, sourceVersion, ...rest } = article as T & { translationStatus?: unknown; sourceVersion?: unknown };
  return rest;
};

export default factories.createCoreController(ARTICLE, ({ strapi }) => ({
  /** Published articles of one language (?locale=fr), newest first. English without a locale. */
  async publicList(ctx) {
    const locale = blogLocale(ctx.query.locale);
    if (!locale) return ctx.notFound('Unknown language');
    const articles = await strapi.documents(ARTICLE).findMany({ status: 'published', locale, limit: 200, populate: ['cover'] });
    articles.sort((a, b) => time(b) - time(a));
    return { data: articles.map(hide), meta: { count: articles.length, locale } };
  },
  /** One published article and the languages it is published in, with their addresses. */
  async publicBySlug(ctx) {
    const locale = blogLocale(ctx.query.locale);
    if (!locale) return ctx.notFound('Unknown language');
    const article = await strapi.documents(ARTICLE).findFirst({ status: 'published', locale, filters: { slug: ctx.params.slug }, populate: ['cover'] });
    if (!article) return ctx.notFound('Article not found');
    const versions = await strapi.documents(ARTICLE).findMany({ status: 'published', locale: '*', filters: { documentId: article.documentId }, fields: ['slug', 'locale', 'updatedAt'] });
    return { data: { ...hide(article), versions: versions.map(({ locale: code, slug, updatedAt }) => ({ locale: code, slug, updatedAt })) } };
  },
  /** Every published article in every language, for the sitemap and language links. */
  async publicIndex() {
    const entries = await strapi.documents(ARTICLE).findMany({ status: 'published', locale: '*', limit: 10000, fields: ['slug', 'locale', 'updatedAt', 'publishedAt'] });
    return { data: entries.map(({ documentId, locale, slug, updatedAt, publishedAt }) => ({ documentId, locale, slug, updatedAt, publishedAt })) };
  },
}));
