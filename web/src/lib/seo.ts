import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { isTargetLocale, SOURCE, type Locale } from '@/lib/i18n';
import { blogPath } from '@/lib/site';
import { getArticle, getLiveLocales, isLive, type Version } from '@/lib/strapi';

/**
 * hreflang links of a page that exists in every live language (home, sections, About): each live
 * language, plus x-default (English). Each page is its own canonical address.
 */
export async function pageAlternates(locale: Locale, path: string): Promise<NonNullable<Metadata['alternates']>> {
  const live = await getLiveLocales();
  return {
    canonical: blogPath(locale, path),
    ...(locale === SOURCE ? { types: { 'application/rss+xml': blogPath(SOURCE, '/rss.xml') } } : {}),
    languages: { ...Object.fromEntries(live.map((code) => [code, blogPath(code, path)])), 'x-default': blogPath(SOURCE, path) },
  };
}

/** hreflang links of an article: only the languages it is published in. */
export function articleAlternates(locale: Locale, slug: string, versions: Version[]): NonNullable<Metadata['alternates']> {
  const english = versions.find((version) => version.locale === SOURCE);
  const languages: Record<string, string> = Object.fromEntries(versions.map((version) => [version.locale, blogPath(version.locale, `/articles/${version.slug}`)]));
  if (english) languages['x-default'] = blogPath(SOURCE, `/articles/${english.slug}`);
  return { canonical: blogPath(locale, `/articles/${slug}`), languages: versions.length > 1 ? languages : undefined };
}

/**
 * The language of a translated page (/fr/blog/...). An unknown language answers 404. A language
 * that is not online yet sends the reader to the English page (temporary redirect), so a typed or
 * guessed address still leads somewhere until that language is published.
 */
export async function translatedLocale(params: Promise<{ locale: string }>, path: string): Promise<Locale> {
  const { locale } = await params;
  if (!isTargetLocale(locale)) notFound();
  if (!(await isLive(locale))) redirect(blogPath(SOURCE, path));
  return locale;
}

/**
 * The language of a translated article. When the article is not published in that language but
 * the address is an English article's, the reader goes to the English article (temporary redirect).
 */
export async function translatedArticle(params: Promise<{ locale: string; slug: string }>): Promise<{ locale: Locale; slug: string }> {
  const { locale, slug } = await params;
  if (!isTargetLocale(locale)) notFound();
  if (!(await getArticle(locale, slug))) {
    if (await getArticle(SOURCE, slug)) redirect(blogPath(SOURCE, `/articles/${slug}`));
    notFound();
  }
  return { locale, slug };
}
