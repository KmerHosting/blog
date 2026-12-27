import type { Metadata } from 'next';
import { ogLocale, SOURCE, type Locale } from '@/lib/i18n';
import { blogUrl, SITE } from '@/lib/site';

type Share = { name: string; title: string; description: string; path: string; locale: Locale; version?: string; article?: { publishedTime?: string; modifiedTime?: string; section?: string } };

/** Address of the picture for shared links. The version changes with the page, so networks fetch it again. */
export function shareImage(name: string, version?: string, locale: Locale = SOURCE) {
  const stamp = version ? Date.parse(version) : NaN;
  const query = new URLSearchParams();
  if (locale !== SOURCE) query.set('lang', locale);
  if (!Number.isNaN(stamp)) query.set('v', String(stamp));
  const search = query.toString();
  return `${SITE}/share/${name}.jpg${search ? `?${search}` : ''}`;
}

/** Open Graph and X cards of a page. */
export function shareMetadata({ name, title, description, path, locale, version, article }: Share): Pick<Metadata, 'openGraph' | 'twitter'> {
  const image = { url: shareImage(name, version, locale), width: 1200, height: 630, alt: title, type: 'image/jpeg' };
  const common = { siteName: 'KmerHosting Blog', locale: ogLocale(locale), title, description, url: blogUrl(locale, path || '/'), images: [image] };
  return {
    openGraph: article ? { type: 'article', ...common, ...article } : { type: 'website', ...common },
    twitter: { card: 'summary_large_image', site: '@kmerhosting', title, description, images: [image] },
  };
}
