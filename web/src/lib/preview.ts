import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Preview of drafts from the Strapi admin (docs/ADMIN.md). The CMS and the blog share PREVIEW_SECRET;
 * the admin's Preview button opens /blog/preview with it. True when the secret sent matches
 * (compared in constant time); false when it does not or when no secret is set (preview off).
 */
export function previewSecretMatches(sent: string | null) {
  const secret = process.env.PREVIEW_SECRET;
  if (!secret || !sent) return false;
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(sent), digest(secret));
}
