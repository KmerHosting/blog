import { unstable_cache } from 'next/cache';
import { draftMode } from 'next/headers';
import { isLocale, SOURCE, type Locale } from '@/lib/i18n';
import { messages } from '@/lib/messages';

export type ContentBlock = { type?: string; level?: number; children?: ContentBlock[]; text?: string };

export type MediaFile = {
  url?: string;
  alternativeText?: string | null;
  caption?: string | null;
  width?: number | null;
  height?: number | null;
  formats?: Record<string, { url?: string; width?: number } | undefined> | null;
};

export type Section = 'News' | 'Guides' | 'Stories';

export type Article = {
  id?: number;
  documentId?: string;
  locale?: string;
  title: string;
  slug: string;
  excerpt: string;
  section?: Section | null;
  /** The picture on computers, and wherever the two below are missing. */
  cover?: MediaFile | null;
  coverTablet?: MediaFile | null;
  coverMobile?: MediaFile | null;
  coverCredit?: string | null;
  /** What the picture shows, in the language of the article. Empty: the text of the file, in English. */
  coverAlt?: string | null;
  content: ContentBlock[];
  category: string;
  author: string;
  readingTime: number;
  featured?: boolean;
  publishedAt?: string;
  updatedAt?: string;
  createdAt?: string;
  /** Set by the editor. publishedAt and updatedAt move at every save, so they are not shown. */
  publishedOn?: string | null;
  updatedOn?: string | null;
  seoTitle?: string;
  seoDescription?: string;
};

/** One published language of an article. */
export type Version = { locale: Locale; slug: string; updatedAt?: string };
export type ArticleWithVersions = Article & { versions: Version[] };
/** One entry of the index of every published article in every language. */
export type IndexEntry = { documentId: string; locale: Locale; slug: string; updatedAt?: string; publishedAt?: string; publishedOn?: string | null; updatedOn?: string | null };

export type AboutPage = {
  title: string;
  intro?: string | null;
  cover?: MediaFile | null;
  coverCredit?: string | null;
  content?: ContentBlock[] | null;
};

const TEXT_KEYS = ['homeTitle', 'homeIntro', 'newsTitle', 'newsIntro', 'guidesTitle', 'guidesIntro', 'storiesTitle', 'storiesIntro', 'footerText'] as const;
export type PageTexts = Record<(typeof TEXT_KEYS)[number], string>;

const STRAPI_URL = process.env.STRAPI_INTERNAL_URL ?? 'http://127.0.0.1:1337';
const query = (locale: Locale) => (locale === SOURCE ? '' : `?locale=${encodeURIComponent(locale)}`);

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(STRAPI_URL + path, { next: { revalidate: 60 }, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Strapi request failed: ' + res.status);
  return res.json() as Promise<T>;
}

/** An article in a list: everything but its text. */
export type ListedArticle = Omit<Article, 'content'>;

/** Articles asked for at once. */
const BATCH = 100;

/**
 * Every published article of one language, whatever their number: the CMS gives them by pages, each
 * starting after the last article of the one before (meta.next).
 */
async function everyArticle(locale: Locale, withText: boolean): Promise<Article[]> {
  const articles = new Map<string, Article>();
  let after: string | null = '';
  while (after !== null) {
    const params: URLSearchParams = new URLSearchParams({ locale, limit: String(BATCH), after, ...(withText ? {} : { content: '0' }) });
    const res: Response = await fetch(`${STRAPI_URL}/api/public-articles?${params}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('Strapi request failed: ' + res.status);
    const { data = [], meta } = (await res.json()) as { data?: Article[]; meta?: { next?: string | null } };
    for (const article of data) articles.set(article.documentId ?? article.slug, article);
    // A page that does not move on would be asked for ever.
    after = meta?.next && meta.next !== after ? meta.next : null;
  }
  const date = (article: Article) => Date.parse(article.publishedOn ?? article.createdAt ?? '') || 0;
  return [...articles.values()].sort((a, b) => date(b) - date(a));
}

/**
 * Published articles of one language, newest first, without their text: Next.js does not cache an
 * answer over 2 MB.
 */
export const getArticles = unstable_cache(async (locale: Locale = SOURCE): Promise<ListedArticle[]> => {
  const articles = await everyArticle(locale, false);
  return articles.map((article) => Object.fromEntries(Object.entries(article).filter(([key]) => key !== 'content')) as ListedArticle);
}, ['articles'], { revalidate: 60 });

/** The same with their text, straight from the CMS (search file). */
export const getFullArticles = (locale: Locale) => everyArticle(locale, true);

type ArticlePayload = { data: Article & { versions?: { locale: string; slug: string; updatedAt?: string }[] } };

/**
 * An article as it stands in the CMS, draft included, for the admin's Preview (draft mode). Asked
 * with the secret shared with the CMS, never cached. Null when it does not exist.
 */
export async function getPreviewArticle(by: { documentId: string } | { slug: string }, locale: Locale, status: 'draft' | 'published' = 'draft') {
  const secret = process.env.PREVIEW_SECRET;
  if (!secret) return null;
  const params = new URLSearchParams({ ...by, locale, status });
  const res = await fetch(`${STRAPI_URL}/api/preview-article?${params}`, { cache: 'no-store', headers: { Accept: 'application/json', 'x-preview-secret': secret } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Strapi request failed: ' + res.status);
  return ((await res.json()) as ArticlePayload).data ?? null;
}

/** One published article and its published languages. In draft mode (admin preview), its draft. */
export async function getArticle(locale: Locale, slug: string): Promise<ArticleWithVersions | null> {
  try {
    const data = (await draftMode()).isEnabled
      ? await getPreviewArticle({ slug }, locale)
      : (await getJson<ArticlePayload>('/api/public-articles/' + encodeURIComponent(slug) + query(locale))).data;
    if (!data) return null;
    const versions = (data.versions ?? []).flatMap((version) => (isLocale(version.locale) ? [{ ...version, locale: version.locale }] : []));
    return { ...data, versions };
  } catch (error) {
    // Only a missing article is "not found"; an outage shows the error page.
    if (error instanceof Error && error.message.endsWith(': 404')) return null;
    throw error;
  }
}

type IndexPayload = { data?: (Omit<IndexEntry, 'locale'> & { locale: string })[] };
const entriesOf = (payload: IndexPayload): IndexEntry[] => (payload.data ?? []).flatMap((entry) => (isLocale(entry.locale) ? [{ ...entry, locale: entry.locale }] : []));

/** Every published article in every language (sitemap, language links). */
export async function getIndex(): Promise<IndexEntry[]> {
  return entriesOf(await getJson<IndexPayload>('/api/public-article-index'));
}

/** The same, as the CMS has it now: tells the search file whether something changed. */
export async function getFreshIndex(): Promise<IndexEntry[]> {
  const res = await fetch(`${STRAPI_URL}/api/public-article-index`, { cache: 'no-store', headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Strapi request failed: ' + res.status);
  return entriesOf((await res.json()) as IndexPayload);
}

/**
 * Languages in which the blog is online: English, and every language with at least one published
 * article. A language nobody has published in yet has no pages.
 */
export async function getLiveLocales(): Promise<Locale[]> {
  const index = await getIndex().catch(() => [] as IndexEntry[]);
  const live = new Set<Locale>([SOURCE, ...index.map((entry) => entry.locale)]);
  return [...live];
}

export async function isLive(locale: Locale) {
  if (locale === SOURCE) return true;
  return (await getLiveLocales()).includes(locale);
}

/**
 * Articles to list in one language: its translations first, then the English articles that have no
 * translation in it (shown with an "EN" mark and linked to the English page).
 */
export async function getListing(locale: Locale): Promise<ListedArticle[]> {
  if (locale === SOURCE) return getArticles(SOURCE);
  const [translated, english] = await Promise.all([getArticles(locale), getArticles(SOURCE)]);
  const done = new Set(translated.map((article) => article.documentId));
  return [...translated, ...english.filter((article) => !done.has(article.documentId))];
}

/** Texts written in the CMS ("Page texts"). An empty field, or a translation not yet reviewed, keeps the built-in text. */
export async function getPageTexts(locale: Locale = SOURCE): Promise<PageTexts> {
  const payload = await getJson<{ data: Partial<PageTexts> | null }>('/api/public-blog-setting' + query(locale)).catch(() => null);
  const saved = payload?.data ?? {};
  const builtIn = messages(locale);
  return Object.fromEntries(TEXT_KEYS.map((key) => [key, saved[key]?.trim() || builtIn[key]])) as PageTexts;
}

/** The About page of one language; null until written (and, for a translation, reviewed). */
export async function getAbout(locale: Locale = SOURCE) {
  const payload = await getJson<{ data: AboutPage | null }>('/api/public-about-page' + query(locale)).catch(() => null);
  return payload?.data ?? null;
}

export const sectionOf = (article: Pick<Article, 'section'>): Section => article.section ?? 'Guides';
/** Language of an article as returned by the CMS (English when the CMS gives none). */
export const localeOf = (article: Pick<Article, 'locale'>): Locale => (isLocale(article.locale) ? article.locale : SOURCE);
