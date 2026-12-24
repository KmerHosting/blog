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
  title: string;
  slug: string;
  excerpt: string;
  section?: Section | null;
  cover?: MediaFile | null;
  coverCredit?: string | null;
  content: ContentBlock[];
  category: string;
  author: string;
  readingTime: number;
  featured?: boolean;
  publishedAt?: string;
  updatedAt?: string;
  seoTitle?: string;
  seoDescription?: string;
};

export type AboutPage = {
  title: string;
  intro?: string | null;
  cover?: MediaFile | null;
  coverCredit?: string | null;
  content?: ContentBlock[] | null;
};

const TEXTS = {
  homeTitle: 'The KmerHosting Blog',
  homeIntro: 'News, guides and stories for people who run websites and servers.',
  newsTitle: 'News',
  newsIntro: 'What changes at KmerHosting, and what it means for you.',
  guidesTitle: 'Guides',
  guidesIntro: 'Step by step help for hosting, servers, domains, email and databases.',
  storiesTitle: 'Stories',
  storiesIntro: 'Longer reads about how the internet works, and what happens when it does not.',
  footerText: 'News, guides and stories for people who run websites and servers.',
};
export type PageTexts = typeof TEXTS;

const STRAPI_URL = process.env.STRAPI_INTERNAL_URL ?? 'http://127.0.0.1:1337';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(STRAPI_URL + path, { next: { revalidate: 60 }, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Strapi request failed: ' + res.status);
  return res.json() as Promise<T>;
}

export async function getArticles() {
  const payload = await getJson<{ data: Article[] }>('/api/public-articles');
  return payload.data ?? [];
}

export async function getArticle(slug: string) {
  try {
    const payload = await getJson<{ data: Article }>('/api/public-articles/' + encodeURIComponent(slug));
    return payload.data ?? null;
  } catch (error) {
    // Only a missing article is "not found"; an outage shows the error page.
    if (error instanceof Error && error.message.endsWith(': 404')) return null;
    throw error;
  }
}

/** Texts written in the CMS ("Page texts"). An empty field keeps the text above. */
export async function getPageTexts(): Promise<PageTexts> {
  const payload = await getJson<{ data: Partial<PageTexts> | null }>('/api/public-blog-setting').catch(() => null);
  const saved = payload?.data ?? {};
  return Object.fromEntries(
    Object.entries(TEXTS).map(([key, text]) => [key, saved[key as keyof PageTexts]?.trim() || text]),
  ) as PageTexts;
}

export async function getAbout() {
  const payload = await getJson<{ data: AboutPage | null }>('/api/public-about-page').catch(() => null);
  return payload?.data ?? null;
}

export const sectionOf = (article: Article): Section => article.section ?? 'Guides';
