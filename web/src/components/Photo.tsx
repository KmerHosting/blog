import { mediaSources, mediaUrl } from '@/lib/media';
import type { MediaFile } from '@/lib/strapi';

type PhotoProps = {
  image?: MediaFile | null;
  /** The pictures made for a tablet and for a phone. Where one is missing, `image` is shown. */
  tablet?: MediaFile | null;
  mobile?: MediaFile | null;
  sizes: string;
  priority?: boolean;
  decorative?: boolean;
  /** Description to read instead of the one of the file, and its language when it is not the one of the page. */
  alt?: string;
  altLang?: string;
};

/** Every size of a picture for srcset; its only address when the CMS gives no width. */
const sourceSet = (image: MediaFile) =>
  mediaSources(image).map((source) => `${source.url} ${source.width}w`).join(', ') || mediaUrl(image.url) || undefined;

/** A picture of the CMS. The browser picks the size it needs, and the picture made for its screen. */
export default function Photo({ image, tablet, mobile, sizes, priority = false, decorative = false, alt, altLang }: PhotoProps) {
  const sources = image ? mediaSources(image) : [];
  const src = sources.find((source) => source.width >= 1000)?.url ?? mediaUrl(image?.url);
  if (!image || !src) return null;
  const photo = (
    // The CMS already makes every size: next/image would only do the same work again.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      srcSet={sources.length > 1 ? sources.map((source) => `${source.url} ${source.width}w`).join(', ') : undefined}
      sizes={sources.length > 1 ? sizes : undefined}
      alt={decorative ? '' : (alt ?? image.alternativeText ?? '')}
      lang={altLang}
      width={image.width || undefined}
      height={image.height || undefined}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
    />
  );
  // The limits of the style sheets. A phone without its own picture shows the PC one, not the tablet one.
  const screens = [{ media: '(max-width: 41.98rem)', file: mobile }, { media: '(min-width: 42rem) and (max-width: 65.98rem)', file: tablet }]
    .flatMap(({ media, file }) => {
      const srcSet = file ? sourceSet(file) : undefined;
      return file && srcSet ? [{ media, srcSet, width: file.width || undefined, height: file.height || undefined }] : [];
    });
  if (!screens.length) return photo;
  return (
    <picture>
      {screens.map((screen) => <source key={screen.media} {...screen} sizes={sizes} />)}
      {photo}
    </picture>
  );
}
