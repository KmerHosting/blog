/**
 * GET /blog/visitor: the visitor's country, from Cloudflare's CF-IPCountry header (forwarded by
 * Nginx). Blog pages are static, so the language card (components/LanguageSuggestion.tsx) asks
 * for it after the page has loaded, as the main site's server reads it for its own card.
 */
export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const header = (request.headers.get('cf-ipcountry') ?? '').trim().toUpperCase();
  // Cloudflare's XX (unknown) passes but has no entry in the country table, like null.
  const country = /^[A-Z]{2}$/.test(header) ? header : null;
  return Response.json({ country }, {
    headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
  });
}
