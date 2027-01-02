import { isLocale } from '@/lib/i18n';
import { searchEnabled, searchFile } from '@/lib/search-index';

/**
 * GET /blog/search-index/<language>: the published pages of one language, for the search in the
 * reader's browser. The question of the reader is never part of a request. Browsers ask again each time
 * and get a 304 while nothing changed, so that a removed article leaves the search.
 */
export const dynamic = 'force-dynamic';

const HEADERS = { 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-cache' };
const missing = () => new Response(null, { status: 404, headers: { ...HEADERS, 'Cache-Control': 'no-store' } });

export async function GET(request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!searchEnabled() || !isLocale(locale)) return missing();
  let file;
  try {
    file = await searchFile(locale);
  } catch (error) {
    console.error(`Search file of ${locale} not made:`, error);
    return new Response(null, { status: 503, headers: { ...HEADERS, 'Cache-Control': 'no-store', 'Retry-After': '30' } });
  }
  if (!file) return missing();
  // Weak: the file may be compressed on the way.
  const headers = { ...HEADERS, ETag: `W/"${file.version}"` };
  if (request.headers.get('if-none-match')?.includes(`"${file.version}"`)) return new Response(null, { status: 304, headers });
  return new Response(file.body, { headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
}
