import { LOCALES, SOURCE, type Locale } from '@/lib/i18n';
import { blogPath, ORIGIN } from '@/lib/site';
import type { IndexEntry } from '@/lib/strapi';

/**
 * Links inside an article. The CMS keeps the same English address in every language (a translation
 * must have the same blocks as its source), so the language is added when the page is rendered.
 */

/** The documentation has no Persian, Urdu or Punjabi, and its API reference is in English only. */
const WITHOUT_DOCS = new Set<Locale>([SOURCE, 'fa', 'ur', 'pa']);
const DASHBOARD = 'https://dash.kmerhosting.com';

const PREFIX = new Set<string>(LOCALES);
const hasLanguage = (path: string) => PREFIX.has(path.split('/')[1] ?? '');

export type LinkIndex = Pick<IndexEntry, 'documentId' | 'locale' | 'slug'>[];

/** The path of a page of kmerhosting.com in one language; unchanged when that page has no such version. */
function localPath(path: string, locale: Locale, index: LinkIndex): string {
  if (path === '/docs' || path.startsWith('/docs/')) {
    const rest = path.slice('/docs'.length);
    return WITHOUT_DOCS.has(locale) || hasLanguage(rest) || /^\/api-reference(\/|$)/.test(rest) ? path : `/docs/${locale}${rest}`;
  }
  // Already in a language, or a file (llms.txt, sitemap.xml) or an address for programs.
  if (hasLanguage(path) || /\.[a-z0-9]+$/i.test(path) || /^\/(api|blog\/(media|share|preview|visitor))(\/|$)/.test(path)) return path;
  const article = /^\/blog\/articles\/([^/]+)\/?$/.exec(path);
  if (article) {
    const source = index.find((entry) => entry.locale === SOURCE && entry.slug === article[1]);
    const version = source && index.find((entry) => entry.locale === locale && entry.documentId === source.documentId);
    return version ? blogPath(locale, `/articles/${version.slug}`) : path;
  }
  return `/${locale}${path === '/' ? '/' : path}`;
}

/** Address of a link for the reader of `locale`. Other sites, the dashboard and anchors are kept. */
export function localizeUrl(url: string, locale: Locale, index: LinkIndex): string {
  if (locale === SOURCE) return url;
  const own = url.startsWith('/') && !url.startsWith('//');
  let target: URL;
  try {
    target = new URL(url, ORIGIN);
  } catch {
    return url;
  }
  if (target.origin !== ORIGIN || (!own && !/^https?:/i.test(url))) return url;
  return `${own ? '' : ORIGIN}${localPath(target.pathname, locale, index)}${target.search}${target.hash}`;
}

/** An address shown as a button when it stands alone in its paragraph: an order form, or the migration request. */
export function actionOf(url: string): 'order' | 'migrate' | null {
  let target: URL;
  try {
    target = new URL(url, ORIGIN);
  } catch {
    return null;
  }
  if (target.origin === DASHBOARD) return 'order';
  const path = hasLanguage(target.pathname) ? target.pathname.replace(/^\/[^/]+/, '') : target.pathname;
  return target.origin === ORIGIN && /^\/migrate\/?$/.test(path) ? 'migrate' : null;
}
