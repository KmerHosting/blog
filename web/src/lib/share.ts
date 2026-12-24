import type { Metadata } from 'next';
import { SITE } from '@/lib/site';

type Share = { name: string; title: string; description: string; path: string; version?: string; article?: { publishedTime?: string; modifiedTime?: string; section?: string } };

/** Address of the picture for shared links. The version changes with the page, so networks fetch it again. */
export function shareImage(name: string, version?: string) {
  const stamp = version ? Date.parse(version) : NaN;
  return `${SITE}/share/${name}.jpg${Number.isNaN(stamp) ? '' : `?v=${stamp}`}`;
}

/** Open Graph and X cards of a page. */
export function shareMetadata({ name, title, description, path, version, article }: Share): Pick<Metadata, 'openGraph' | 'twitter'> {
  const image = { url: shareImage(name, version), width: 1200, height: 630, alt: title, type: 'image/jpeg' };
  const common = { siteName: 'KmerHosting Blog', locale: 'en_US', title, description, url: `${SITE}${path}`, images: [image] };
  return {
    openGraph: article ? { type: 'article', ...common, ...article } : { type: 'website', ...common },
    twitter: { card: 'summary_large_image', site: '@kmerhosting', title, description, images: [image] },
  };
}
