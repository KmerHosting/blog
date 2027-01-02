import { SOURCE, type Locale } from '@/lib/i18n';
import { BASE } from '@/lib/site';
import type { MediaFile } from '@/lib/strapi';

/** Address of a CMS picture for readers: /uploads/… becomes /blog/media/…. Other addresses are kept. */
export function mediaUrl(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null;
  const file = /^(?:https:\/\/blog\.kmerhosting\.com|https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?)?\/uploads\/(.+)$/.exec(url.trim());
  if (file) return `${BASE}/media/${file[1]}`;
  return /^https:\/\//i.test(url.trim()) ? url.trim() : null;
}

/** Every size the CMS made of a picture, smallest first. */
export function mediaSources(image: MediaFile) {
  const sizes = [...Object.values(image.formats ?? {}), { url: image.url, width: image.width ?? undefined }];
  const seen = new Set<number>();
  return sizes
    .flatMap((size) => {
      const url = mediaUrl(size?.url);
      return url && size?.width && size.width >= 400 && !seen.has(size.width) && seen.add(size.width) ? [{ url, width: size.width }] : [];
    })
    .sort((a, b) => a.width - b.width);
}

/** Whether an article has a picture to show. Without one, every place shows its title and summary instead. */
export const hasCover = (article: { cover?: MediaFile | null }) => Boolean(mediaUrl(article.cover?.url));

const plain = (text: string) => text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();

/**
 * What the picture of an article shows, for readers who do not see it: the text written for this
 * language, otherwise the one of the file (in English). Nothing when it only repeats the title, which
 * is read just after.
 */
export function coverText(article: { title: string; cover?: MediaFile | null; coverAlt?: string | null }, locale: Locale): { alt: string; altLang?: string } {
  const own = article.coverAlt?.trim();
  const alt = own || article.cover?.alternativeText?.trim() || '';
  if (!alt || plain(alt) === plain(article.title)) return { alt: '' };
  return own || locale === SOURCE ? { alt } : { alt, altLang: SOURCE };
}
