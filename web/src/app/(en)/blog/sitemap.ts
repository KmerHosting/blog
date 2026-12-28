import type { MetadataRoute } from 'next';
import { SOURCE, type Locale } from '@/lib/i18n';
import { blogUrl } from '@/lib/site';
import { getIndex, type IndexEntry } from '@/lib/strapi';

/**
 * kmerhosting.com/blog/sitemap.xml: every page of the blog in every language that is online, each with
 * the addresses of its other languages (hreflang). A language appears once an article is published in it.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const index = await getIndex().catch(() => [] as IndexEntry[]);
  const live: Locale[] = [SOURCE, ...new Set(index.map((entry) => entry.locale).filter((locale) => locale !== SOURCE))];
  const date = (entry: IndexEntry) => new Date(entry.updatedOn ?? entry.publishedOn ?? entry.publishedAt ?? Date.now());
  const newest = (locale: Locale) => index.filter((entry) => entry.locale === locale).map(date).sort((a, b) => b.getTime() - a.getTime())[0];
  const languages = (path: string) => ({ ...Object.fromEntries(live.map((locale) => [locale, blogUrl(locale, path)])), 'x-default': blogUrl(SOURCE, path) });

  const pages = live.flatMap((locale) => [
    { url: blogUrl(locale), lastModified: newest(locale), changeFrequency: 'weekly' as const, priority: 1, alternates: { languages: languages('/') } },
    ...['/news', '/guides', '/stories', '/about'].map((path) => ({ url: blogUrl(locale, path), changeFrequency: 'weekly' as const, priority: 0.6, alternates: { languages: languages(path) } })),
  ]);

  const byDocument = Map.groupBy(index, (entry) => entry.documentId);
  const articles = index.map((entry) => {
    const versions = byDocument.get(entry.documentId) ?? [entry];
    const english = versions.find((version) => version.locale === SOURCE);
    const alternates = Object.fromEntries(versions.map((version) => [version.locale, blogUrl(version.locale, `/articles/${version.slug}`)]));
    if (english) alternates['x-default'] = blogUrl(SOURCE, `/articles/${english.slug}`);
    return {
      url: blogUrl(entry.locale, `/articles/${entry.slug}`),
      lastModified: date(entry),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
      ...(versions.length > 1 ? { alternates: { languages: alternates } } : {}),
    };
  });
  return [...pages, ...articles];
}
