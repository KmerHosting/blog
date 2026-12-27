import { SOURCE, type Locale } from '@/lib/i18n';

/** English pages are at kmerhosting.com/blog, the others at kmerhosting.com/<language>/blog. */
export const BASE = '/blog';
export const ORIGIN = 'https://kmerhosting.com';
export const SITE = `${ORIGIN}${BASE}`;

/** Address of a file of the blog (pictures in public/blog, CMS media): the same in every language. */
export const at = (path: string) => (path === '/' ? BASE : `${BASE}${path}`);

/** Address of a page of the blog in one language: blogPath('fr', '/news') is /fr/blog/news. */
export function blogPath(locale: Locale, path = '/') {
  const prefix = locale === SOURCE ? BASE : `/${locale}${BASE}`;
  return path === '/' ? prefix : `${prefix}${path}`;
}
export const blogUrl = (locale: Locale, path = '/') => `${ORIGIN}${blogPath(locale, path)}`;

/** A page of kmerhosting.com in the reader's language (the main site uses the same prefixes). */
export const mainSite = (locale: Locale, path: string) => `${ORIGIN}${locale === SOURCE ? '' : `/${locale}`}${path}`;

/** The page path inside the blog, without language or /blog: /fr/blog/news gives /news. */
export function pageOf(pathname: string) {
  const match = /^(?:\/[A-Za-z-]+)?\/blog(\/.*)?$/.exec(pathname);
  return match?.[1] || '/';
}
