import { articleDates, articlePath } from '@/components/ArticleCard';
import { blogUrl, ORIGIN } from '@/lib/site';
import { getArticles, getPageTexts } from '@/lib/strapi';

export const revalidate = 60;

const xml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** GET /blog/rss.xml: the English articles, newest first. */
export async function GET() {
  const [articles, texts] = await Promise.all([getArticles('en'), getPageTexts('en')]);
  const items = articles.map((article) => {
    const url = `${ORIGIN}${articlePath(article)}`;
    const { published } = articleDates(article);
    return `<item><title>${xml(article.title)}</title><link>${url}</link><guid>${url}</guid>${published ? `<pubDate>${new Date(published).toUTCString()}</pubDate>` : ''}<description>${xml(article.excerpt)}</description></item>`;
  });
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>KmerHosting Blog</title><link>${blogUrl('en')}</link><atom:link href="${blogUrl('en', '/rss.xml')}" rel="self" type="application/rss+xml" /><description>${xml(texts.homeIntro)}</description><language>en</language>${items.join('')}</channel></rss>`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
