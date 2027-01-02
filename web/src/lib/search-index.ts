import { createHash } from 'node:crypto';
import { articleHeadings, childrenOf, plainText, type ArticleNode } from '@/components/ArticleBlocks';
import type { Locale } from '@/lib/i18n';
import type { SearchDoc, SearchIndex } from '@/lib/search';
import { blogPath } from '@/lib/site';
import { getAbout, getFreshIndex, getFullArticles, getPageTexts, sectionOf, type AboutPage, type Article, type PageTexts } from '@/lib/strapi';

/**
 * The file searched by the reader's browser (lib/search.ts), one per language, made from published
 * articles only. Kept in memory and made again when a published page of the language changes.
 */

/** BLOG_SEARCH=off takes the search away: no button, no file. Read while the server runs, so a restart is enough. */
export const searchEnabled = () => process.env.BLOG_SEARCH?.trim().toLowerCase() !== 'off';

/** An example longer than this is an output or a whole file: its start is enough to find it. */
const CODE = 400;
/** Above this size of one language, search on the server instead (web/README.md, "Search"). */
const LARGE = 1_000_000;

/** Text of a block, with a space between the items of a list and the cells of a table. */
function textOf(node: ArticleNode): string {
  if (node.type === 'image') return node.image?.caption ?? '';
  if (node.type === 'code') return plainText(node).slice(0, CODE);
  const children = childrenOf(node);
  if (children.some((child) => child.type && !['text', 'link'].includes(child.type))) return children.map(textOf).join(' ');
  return plainText(node).replace(/^\s*\|[\s:|-]+\|\s*$/gm, ' ').replace(/^\s*\||\|\s*$/gm, ' ').replace(/ \| /g, ' ');
}

const clean = (text: string) => text.normalize('NFC').replace(/[\p{Cc}\s]+/gu, ' ').trim();

const LETTERS = { News: 'n', Guides: 'g', Stories: 's' } as const;

function docOf(url: string, title: string, excerpt: string, content: ArticleNode[]): SearchDoc {
  return {
    u: url,
    t: clean(title),
    x: clean(excerpt),
    h: [...articleHeadings(content).values()].map(({ id, text }) => [id, clean(text)]),
    b: content.filter((block) => block && typeof block === 'object' && block.type !== 'heading').map((block) => clean(textOf(block))).filter(Boolean).join(' '),
  };
}

/** Only these fields leave the server: nothing else of the CMS answer is copied. */
export function buildIndex(locale: Locale, articles: Article[], texts: PageTexts, about: AboutPage | null): SearchIndex {
  const byId = new Map(articles.map((article) => [article.documentId ?? article.slug, article]));
  const docs: SearchDoc[] = [...byId.values()].map((article) => ({
    ...docOf(blogPath(locale, `/articles/${article.slug}`), article.title, article.excerpt, Array.isArray(article.content) ? article.content : []),
    s: LETTERS[sectionOf(article)],
  }));
  docs.push(
    docOf(blogPath(locale, '/news'), texts.newsTitle, texts.newsIntro, []),
    docOf(blogPath(locale, '/guides'), texts.guidesTitle, texts.guidesIntro, []),
    docOf(blogPath(locale, '/stories'), texts.storiesTitle, texts.storiesIntro, []),
  );
  if (about) docs.push(docOf(blogPath(locale, '/about'), about.title, about.intro ?? '', about.content ?? []));
  const version = createHash('sha256').update(JSON.stringify(docs)).digest('hex').slice(0, 16);
  return { v: 1, locale, version, docs };
}

type Kept = { signature: string; checked: number; body: string; version: string };
const kept = new Map<Locale, Kept>();
const pending = new Map<Locale, Promise<Kept | null>>();
/** How long a file is served before the CMS is asked whether something changed. */
const FRESH = 30_000;
/** When the CMS does not answer, the last file is served for this long, then none. */
const OUTAGE = 10 * 60_000;

async function refresh(locale: Locale): Promise<Kept | null> {
  const now = Date.now();
  const last = kept.get(locale);
  try {
    const [entries, texts, about] = await Promise.all([getFreshIndex(), getPageTexts(locale), getAbout(locale)]);
    const own = entries.filter((entry) => entry.locale === locale);
    // A language that is not online has no search.
    if (!own.length) {
      kept.delete(locale);
      return null;
    }
    const signature = createHash('sha256').update(JSON.stringify([own, texts, about])).digest('hex');
    if (last?.signature === signature) {
      last.checked = now;
      return last;
    }
    const index = buildIndex(locale, await getFullArticles(locale), texts, about);
    const body = JSON.stringify(index);
    if (body.length > LARGE) console.warn(`The search file of ${locale} has ${body.length} characters: see "Search" in web/README.md.`);
    const next = { signature, checked: now, body, version: index.version };
    kept.set(locale, next);
    return next;
  } catch (error) {
    if (last && now - last.checked < OUTAGE) return last;
    throw error;
  }
}

/** The file of one language, at most 30 seconds behind the CMS. Null for a language without articles. */
export async function searchFile(locale: Locale) {
  const last = kept.get(locale);
  if (last && Date.now() - last.checked < FRESH) return last;
  let running = pending.get(locale);
  if (!running) {
    running = refresh(locale).finally(() => pending.delete(locale));
    pending.set(locale, running);
  }
  return running;
}
