import { articlePath } from '@/components/ArticleCard';
import { NATIVE_NAMES, SOURCE } from '@/lib/i18n';
import { blogUrl, ORIGIN } from '@/lib/site';
import { getArticles, getLiveLocales, getPageTexts, sectionOf, type Section } from '@/lib/strapi';

export const revalidate = 60;

const SECTIONS: { section: Section; title: 'guidesTitle' | 'newsTitle' | 'storiesTitle' }[] = [
  { section: 'Guides', title: 'guidesTitle' }, { section: 'News', title: 'newsTitle' }, { section: 'Stories', title: 'storiesTitle' },
];
const line = (text: string) => text.replace(/\s+/g, ' ').trim();
const label = (text: string) => line(text).replace(/[[\]\\]/g, '\\$&');

/** GET /blog/llms.txt: the published English articles with their summaries, and where the other languages are. */
export async function GET() {
  const [articles, texts, live] = await Promise.all([getArticles(SOURCE), getPageTexts(SOURCE), getLiveLocales()]);
  const parts = [`# KmerHosting Blog\n\n> ${line(texts.homeIntro)}`];
  for (const { section, title } of SECTIONS) {
    const own = articles.filter((article) => sectionOf(article) === section);
    if (own.length) parts.push(`## ${line(texts[title])}\n\n${own.map((article) => `- [${label(article.title)}](${ORIGIN}${articlePath(article)}): ${line(article.excerpt)}`).join('\n')}`);
  }
  const others = live.filter((locale) => locale !== SOURCE);
  if (others.length) {
    parts.push(`## Other languages\n\nEach article links to its translations, which have their own addresses. The sitemap lists them all.\n\n${others.map((locale) => `- [${NATIVE_NAMES[locale]}](${blogUrl(locale)})`).join('\n')}`);
  }
  parts.push(`## Optional\n\n- [Sitemap](${blogUrl(SOURCE, '/sitemap.xml')}): every article in every language\n- [RSS feed](${blogUrl(SOURCE, '/rss.xml')}): English articles, newest first\n- [KmerHosting](${ORIGIN}/llms.txt): services and prices\n- [Documentation](${ORIGIN}/docs/llms.txt): guides and API reference`);
  return new Response(`${parts.join('\n\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
