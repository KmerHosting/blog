import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { isLocale, SOURCE } from '@/lib/i18n';
import { previewSecretMatches } from '@/lib/preview';
import { blogPath } from '@/lib/site';
import { getPreviewArticle } from '@/lib/strapi';

export const dynamic = 'force-dynamic';

/**
 * Opened by the Preview button of the Strapi admin (config/admin.ts in the CMS):
 * /blog/preview?secret=…&documentId=…&locale=fr&status=draft. With the right secret, turns on
 * draft mode (a cookie for this browser only) and opens the article, whose page then shows the
 * draft. The published version (status=published) opens the public page, without draft mode.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (!previewSecretMatches(params.get('secret'))) return new Response('Invalid preview link', { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const documentId = params.get('documentId');
  const locale = params.get('locale') ?? SOURCE;
  const status = params.get('status') === 'published' ? 'published' : 'draft';
  if (!documentId || !isLocale(locale)) return new Response('Missing or unknown article', { status: 400, headers: { 'Cache-Control': 'no-store' } });
  const article = await getPreviewArticle({ documentId }, locale, status);
  if (!article?.slug) return new Response('No such article in this language yet: save it first.', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const mode = await draftMode();
  if (status === 'draft') mode.enable();
  else mode.disable();
  redirect(blogPath(locale, `/articles/${article.slug}`));
}
