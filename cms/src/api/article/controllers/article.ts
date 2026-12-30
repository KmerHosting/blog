import { createHash, timingSafeEqual } from 'node:crypto';
import { factories } from '@strapi/strapi';
import { blogLocale } from '../../../locales';

const ARTICLE = 'api::article.article';
/** One picture for each screen: computer, tablet, phone. */
const PICTURES = ['cover', 'coverTablet', 'coverMobile'] as const;

const time = (article: object) => {
  // publishedAt moves at every new publication; the article keeps its first date.
  const { publishedOn, createdAt } = article as { publishedOn?: string; createdAt?: string };
  return Date.parse(publishedOn ?? createdAt ?? '');
};

// Fields that only matter to the translation work stay out of the public answers.
const hide = <T extends object>(article: T) => {
  const { translationStatus, sourceVersion, ...rest } = article as T & { translationStatus?: unknown; sourceVersion?: unknown };
  return rest;
};

/** The preview secret sent by the blog matches PREVIEW_SECRET (compared in constant time). */
const previewAllowed = (sent: unknown, secret: string) => {
  if (typeof sent !== 'string' || !sent) return false;
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(sent), digest(secret));
};

export default factories.createCoreController(ARTICLE, ({ strapi }) => ({
  /** Published articles of one language (?locale=fr), newest first. English without a locale. */
  async publicList(ctx) {
    const locale = blogLocale(ctx.query.locale);
    if (!locale) return ctx.notFound('Unknown language');
    const articles = await strapi.documents(ARTICLE).findMany({ status: 'published', locale, limit: 200, populate: [...PICTURES] });
    articles.sort((a, b) => time(b) - time(a));
    return { data: articles.map(hide), meta: { count: articles.length, locale } };
  },
  /** One published article and the languages it is published in, with their addresses. */
  async publicBySlug(ctx) {
    const locale = blogLocale(ctx.query.locale);
    if (!locale) return ctx.notFound('Unknown language');
    const article = await strapi.documents(ARTICLE).findFirst({ status: 'published', locale, filters: { slug: ctx.params.slug }, populate: [...PICTURES] });
    if (!article) return ctx.notFound('Article not found');
    const versions = await strapi.documents(ARTICLE).findMany({ status: 'published', locale: '*', filters: { documentId: article.documentId }, fields: ['slug', 'locale', 'updatedAt'] });
    return { data: { ...hide(article), versions: versions.map(({ locale: code, slug, updatedAt }) => ({ locale: code, slug, updatedAt })) } };
  },
  /**
   * One article as it stands, draft included, for the admin's Preview button (docs/ADMIN.md). Only
   * the blog's server can ask: it sends the shared secret in x-preview-secret. 404 when no secret is
   * set (preview off). ?documentId=… or ?slug=…, with ?locale= and ?status=draft (default) or published.
   */
  async previewArticle(ctx) {
    const secret = process.env.PREVIEW_SECRET;
    if (!secret) return ctx.notFound();
    if (!previewAllowed(ctx.get('x-preview-secret'), secret)) return ctx.unauthorized('Wrong preview secret');
    const locale = blogLocale(ctx.query.locale);
    if (!locale) return ctx.notFound('Unknown language');
    const status = ctx.query.status === 'published' ? 'published' : 'draft';
    const { documentId, slug } = ctx.query as { documentId?: unknown; slug?: unknown };
    let filters: Record<string, string>;
    if (typeof documentId === 'string' && documentId) filters = { documentId };
    else if (typeof slug === 'string' && slug) filters = { slug };
    else return ctx.badRequest('documentId or slug is required');
    const article = await strapi.documents(ARTICLE).findFirst({ status, locale, filters, populate: [...PICTURES] });
    if (!article) return ctx.notFound('Article not found');
    const versions = await strapi.documents(ARTICLE).findMany({ status: 'published', locale: '*', filters: { documentId: article.documentId }, fields: ['slug', 'locale', 'updatedAt'] });
    ctx.set('Cache-Control', 'no-store');
    return { data: { ...hide(article), versions: versions.map(({ locale: code, slug: path, updatedAt }) => ({ locale: code, slug: path, updatedAt })) } };
  },
  /** Every published article in every language, for the sitemap and language links. */
  async publicIndex() {
    const entries = await strapi.documents(ARTICLE).findMany({ status: 'published', locale: '*', limit: 10000, fields: ['slug', 'locale', 'updatedAt', 'publishedAt', 'publishedOn', 'updatedOn'] });
    return { data: entries.map(({ documentId, locale, slug, updatedAt, publishedAt, publishedOn, updatedOn }) => ({ documentId, locale, slug, updatedAt, publishedAt, publishedOn, updatedOn })) };
  },
}));
