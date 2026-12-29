// Loaded with server.js (deploy/bin/blog-web). The pages of a release are built against an empty CMS, and
// the real ones stay in memory, so each start has to write them again. This asks for each of them once,
// as soon as the server and the CMS answer, instead of leaving the wait to the first reader.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const site = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
const cms = process.env.STRAPI_INTERNAL_URL ?? 'http://127.0.0.1:1337';

async function answers(url) {
  for (let i = 0; i < 150; i += 1) {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null);
    await response?.body?.cancel();
    if (response?.ok) return true;
    await sleep(2000, undefined, { ref: false });
  }
  return false;
}

async function warm() {
  const { routes } = JSON.parse(readFileSync(path.join(import.meta.dirname, '.next/prerender-manifest.json'), 'utf8'));
  const pages = Object.entries(routes).filter(([, route]) => route.initialRevalidateSeconds).map(([page]) => page);
  if (!(await answers(`${cms}/_health`)) || !(await answers(`${site}/blog`))) {
    console.warn('The CMS or the blog did not answer: pages are prepared at their first visit.');
    return;
  }
  const seen = new Set();
  const prepare = async (page) => {
    if (seen.has(page)) return '';
    seen.add(page);
    const response = await fetch(site + page, { signal: AbortSignal.timeout(20000) }).catch(() => null);
    return (await response?.text().catch(() => '')) ?? '';
  };
  let sitemap = '';
  for (const page of pages) {
    const body = await prepare(page);
    if (page.endsWith('/sitemap.xml')) sitemap = body;
  }
  // The first page and the lists of the other languages. Articles are written at their first visit.
  for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const { pathname } = new URL(url);
    if (!pathname.includes('/articles/')) await prepare(pathname);
  }
  console.log(`Prepared ${seen.size} pages from the CMS.`);
}

warm().catch((error) => console.warn('Pages not prepared at start:', error));
