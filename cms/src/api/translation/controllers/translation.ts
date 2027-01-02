import { isTargetLocale, SOURCE_LOCALE } from '../../../locales';

/**
 * Routes for the agent that translates the blog (docs/TRANSLATING.md). They need an API token.
 * They read the English text and write translations as drafts. They never publish: publishing a
 * language stays a person's act, in the admin.
 */
const ARTICLE = 'api::article.article';
const SINGLES = { 'page-texts': 'api::blog-setting.blog-setting', about: 'api::about-page.about-page' } as const;
type Single = keyof typeof SINGLES;

const ARTICLE_FIELDS = ['title', 'slug', 'excerpt', 'content', 'coverCredit', 'coverAlt', 'readingTime', 'seoTitle', 'seoDescription'] as const;
const SINGLE_FIELDS: Record<Single, readonly string[]> = {
  'page-texts': ['homeTitle', 'homeIntro', 'newsTitle', 'newsIntro', 'guidesTitle', 'guidesIntro', 'storiesTitle', 'storiesIntro', 'footerText'],
  about: ['title', 'intro', 'coverCredit', 'content'],
};
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Node = { type?: string; text?: string; url?: string; language?: string; level?: number; format?: string; children?: Node[]; image?: { url?: string } };

const pick = (data: Record<string, unknown>, fields: readonly string[]) => Object.fromEntries(fields.filter((field) => field in data).map((field) => [field, data[field]]));

const codeText = (nodes: Node[] = []): string => nodes.map((node) => (node.text ?? '') + codeText(node.children)).join('');

/**
 * A translation keeps the shape of its source: the same blocks in the same order, the same links,
 * pictures and code. Only the words of the text change.
 */
export function shapeProblems(source: Node[], translated: unknown, path = 'content'): string[] {
  if (!Array.isArray(translated)) return [`${path} must be a list of blocks`];
  if (translated.length !== source.length && path === 'content') return [`${path} has ${translated.length} blocks; the English text has ${source.length}`];
  const problems: string[] = [];
  const blocks = translated as Node[];
  source.forEach((from, index) => {
    const to = blocks[index];
    const here = `${path}[${index}]`;
    if (!to || to.type !== from.type) return void problems.push(`${here} must be a ${from.type} block`);
    if (from.level !== to.level || from.format !== to.format) problems.push(`${here} must keep level and format`);
    if (from.type === 'link' && from.url !== to.url) problems.push(`${here} must keep the link ${from.url}`);
    if (from.type === 'image' && from.image?.url !== to.image?.url) problems.push(`${here} must keep its picture`);
    if (from.type === 'code') {
      if (codeText(from.children) !== codeText(to.children) || from.language !== to.language) problems.push(`${here} is code and must stay as it is`);
      return;
    }
    // Inline text may be split differently in another language; elements (links, list items) may not.
    const elements = (nodes: Node[] = []) => nodes.filter((node) => node.type !== 'text');
    const fromElements = elements(from.children);
    const toElements = elements(to.children);
    if (fromElements.length !== toElements.length) problems.push(`${here} must keep its ${fromElements.length} links or items`);
    else problems.push(...shapeProblems(fromElements, toElements, here));
    const inlineCode = (nodes: Node[] = []): string[] => nodes.flatMap((node) => ((node as { code?: boolean }).code ? [node.text ?? ''] : inlineCode(node.children)));
    if (inlineCode(from.children).join('\u0000') !== inlineCode(to.children).join('\u0000')) problems.push(`${here} must keep its inline code as it is`);
  });
  return problems;
}

type Ctx = {
  params: Record<string, string>;
  request: { body?: { data?: unknown } };
  notFound: (message?: string) => unknown;
  badRequest: (message?: string) => unknown;
};

const LANGUAGE_ERROR = 'Unknown language, or English (the source)';

export default ({ strapi }: { strapi: import('@strapi/strapi').Core.Strapi }) => ({
  /** English articles and where their translation stands in one language. */
  async listArticles(ctx: Ctx) {
    const { locale } = ctx.params;
    if (!isTargetLocale(locale)) return ctx.badRequest(LANGUAGE_ERROR);
    const sources = await strapi.documents(ARTICLE).findMany({ status: 'published', locale: SOURCE_LOCALE, limit: 1000, sort: 'publishedAt:desc' });
    const data = [];
    for (const source of sources) {
      const draft = await strapi.documents(ARTICLE).findOne({ documentId: source.documentId, locale, status: 'draft' });
      const published = await strapi.documents(ARTICLE).findOne({ documentId: source.documentId, locale, status: 'published', fields: ['slug', 'updatedAt'] });
      const sourceVersion = (draft as { sourceVersion?: string } | null)?.sourceVersion ?? null;
      data.push({
        documentId: source.documentId,
        slug: source.slug,
        title: source.title,
        updatedAt: source.updatedAt,
        translation: draft
          ? {
              slug: draft.slug,
              status: (draft as { translationStatus?: string }).translationStatus ?? null,
              published: Boolean(published),
              sourceVersion,
              outdated: !sourceVersion || Date.parse(sourceVersion) < Date.parse(String(source.updatedAt)),
            }
          : null,
      });
    }
    return { data, meta: { locale } };
  },

  /** The English text of one article (what to translate), and the current translation draft if any. */
  async readArticle(ctx: Ctx) {
    const { documentId, locale } = ctx.params;
    if (!isTargetLocale(locale)) return ctx.badRequest(LANGUAGE_ERROR);
    const source = await strapi.documents(ARTICLE).findOne({ documentId, locale: SOURCE_LOCALE, status: 'published' });
    if (!source) return ctx.notFound('No published English article with this id');
    const draft = await strapi.documents(ARTICLE).findOne({ documentId, locale, status: 'draft' });
    return { data: { source: { ...pick(source, ARTICLE_FIELDS), updatedAt: source.updatedAt }, translation: draft ? pick(draft, [...ARTICLE_FIELDS, 'translationStatus', 'sourceVersion']) : null } };
  },

  /** Writes (or replaces) the draft translation of one article. It is never published here. */
  async writeArticle(ctx: Ctx) {
    const { documentId, locale } = ctx.params;
    if (!isTargetLocale(locale)) return ctx.badRequest(LANGUAGE_ERROR);
    const source = await strapi.documents(ARTICLE).findOne({ documentId, locale: SOURCE_LOCALE, status: 'published' });
    if (!source) return ctx.notFound('No published English article with this id');
    const body = (ctx.request.body?.data ?? {}) as Record<string, unknown>;
    const data = pick(body, ARTICLE_FIELDS);
    const missing = (['title', 'excerpt', 'content'] as const).filter((field) => !data[field]);
    if (missing.length) return ctx.badRequest(`Required: ${missing.join(', ')}`);
    const slug = (data.slug as unknown) ?? source.slug;
    if (typeof slug !== 'string' || !SLUG.test(slug)) return ctx.badRequest('slug must be lower-case latin letters, digits and dashes (keep the English slug for other scripts)');
    const taken = await strapi.documents(ARTICLE).findFirst({ locale, filters: { slug, documentId: { $ne: documentId } }, fields: ['slug'] });
    if (taken) return ctx.badRequest(`slug "${slug}" is already used by another article in this language`);
    const problems = shapeProblems((source.content ?? []) as Node[], data.content);
    if (problems.length) return ctx.badRequest(`The text must keep the shape of the English one: ${problems.slice(0, 10).join('; ')}`);
    const saved = await strapi.documents(ARTICLE).update({
      documentId,
      locale,
      data: { ...data, slug, translationStatus: 'to_review', sourceVersion: source.updatedAt } as never,
    });
    return { data: { documentId, locale, slug: saved?.slug, status: 'draft', translationStatus: 'to_review' } };
  },

  /** English page texts or About page, and the current translation. */
  async readSingle(ctx: Ctx) {
    const { single, locale } = ctx.params as { single: Single; locale: string };
    const uid = SINGLES[single];
    if (!uid) return ctx.notFound('Unknown page');
    if (!isTargetLocale(locale)) return ctx.badRequest(LANGUAGE_ERROR);
    const source = await strapi.documents(uid).findFirst({ locale: SOURCE_LOCALE });
    const translation = await strapi.documents(uid).findFirst({ locale });
    return { data: { source: source ? pick(source, SINGLE_FIELDS[single]) : null, translation: translation ? pick(translation, [...SINGLE_FIELDS[single], 'translationStatus']) : null } };
  },

  /** Writes the translation of the page texts or About page, marked "to review" (not shown until reviewed). */
  async writeSingle(ctx: Ctx) {
    const { single, locale } = ctx.params as { single: Single; locale: string };
    const uid = SINGLES[single];
    if (!uid) return ctx.notFound('Unknown page');
    if (!isTargetLocale(locale)) return ctx.badRequest(LANGUAGE_ERROR);
    const source = await strapi.documents(uid).findFirst({ locale: SOURCE_LOCALE });
    if (!source) return ctx.notFound('The English version does not exist yet');
    const data = pick((ctx.request.body?.data ?? {}) as Record<string, unknown>, SINGLE_FIELDS[single]);
    if ('content' in data) {
      const problems = shapeProblems(((source as { content?: Node[] }).content ?? []) as Node[], data.content);
      if (problems.length) return ctx.badRequest(`The text must keep the shape of the English one: ${problems.slice(0, 10).join('; ')}`);
    }
    await strapi.documents(uid).update({ documentId: source.documentId, locale, data: { ...data, translationStatus: 'to_review' } as never });
    return { data: { locale, translationStatus: 'to_review' } };
  },
});
