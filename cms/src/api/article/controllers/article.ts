import { createHash, timingSafeEqual } from 'node:crypto';
import { factories, type Core } from '@strapi/strapi';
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

/** Articles in one answer, when the blog asks for them by pages, and rows read from the database at once. */
const PAGE = 100;

/** Every published row, whatever their number, read in batches. locale '*' gives every language. */
async function everyPublished(strapi: Core.Strapi, params: { locale: string; fields?: string[]; populate?: string[] }) {
  const rows: Awaited<ReturnType<ReturnType<typeof strapi.documents<typeof ARTICLE>>['findMany']>> = [];
  for (;;) {
    const batch = await strapi.documents(ARTICLE).findMany({ ...params, status: 'published', sort: 'id:asc', start: rows.length, limit: PAGE } as never);
    rows.push(...batch);
    if (batch.length < PAGE) return rows;
  }
}

/** Everything a list shows: the article without its text. */
const LISTED = ['title', 'slug', 'excerpt', 'section', 'coverCredit', 'coverAlt', 'category', 'author', 'publishedOn', 'updatedOn', 'readingTime', 'featured', 'seoTitle', 'seoDescription', 'createdAt', 'updatedAt', 'publishedAt', 'locale'];

export default factories.createCoreController(ARTICLE, ({ strapi }) => ({
  /**
   * Published articles of one language (?locale=fr), newest first. English without a locale.
   * With ?limit= (100 at most), a page of them in a fixed order: meta.next, sent back as ?after=, gives
   * the next page, and is null on the last one. ?content=0 leaves their text out.
   */
  async publicList(ctx) {
    const locale = blogLocale(ctx.query.locale);
    if (!locale) return ctx.notFound('Unknown language');
    const listed = { locale, populate: [...PICTURES], ...(ctx.query.content === '0' ? { fields: LISTED } : {}) };
    if (ctx.query.limit !== undefined) {
      const limit = Math.min(PAGE, Math.max(1, Math.trunc(Number(ctx.query.limit)) || PAGE));
      const after = typeof ctx.query.after === 'string' ? ctx.query.after : '';
      // One more than asked tells whether there is a next page.
      const found = await strapi.documents(ARTICLE).findMany({ ...listed, status: 'published', sort: 'documentId:asc', limit: limit + 1, ...(after ? { filters: { documentId: { $gt: after } } } : {}) } as never);
      const page = found.slice(0, limit);
      return { data: page.map(hide), meta: { count: page.length, locale, next: found.length > limit ? page[page.length - 1].documentId : null } };
    }
    const articles = await everyPublished(strapi, listed);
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
    const entries = await everyPublished(strapi, { locale: '*', fields: ['slug', 'locale', 'updatedAt', 'publishedAt', 'publishedOn', 'updatedOn'] });
    return { data: entries.map(({ documentId, locale, slug, updatedAt, publishedAt, publishedOn, updatedOn }) => ({ documentId, locale, slug, updatedAt, publishedAt, publishedOn, updatedOn })) };
  },
}));
