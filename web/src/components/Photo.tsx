import { mediaSources, mediaUrl } from '@/lib/media';
import type { MediaFile } from '@/lib/strapi';

type PhotoProps = { image?: MediaFile | null; sizes: string; priority?: boolean; decorative?: boolean };

/** A picture of the CMS. The browser picks the size it needs. */
export default function Photo({ image, sizes, priority = false, decorative = false }: PhotoProps) {
  const sources = image ? mediaSources(image) : [];
  const src = sources.find((source) => source.width >= 1000)?.url ?? mediaUrl(image?.url);
  if (!image || !src) return null;
  return (
    // The CMS already makes every size: next/image would only do the same work again.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      srcSet={sources.length > 1 ? sources.map((source) => `${source.url} ${source.width}w`).join(', ') : undefined}
      sizes={sources.length > 1 ? sizes : undefined}
      alt={decorative ? '' : (image.alternativeText ?? '')}
      width={image.width || undefined}
      height={image.height || undefined}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
    />
  );
}
