import http from 'node:http';

const SECTIONS = ['News', 'Guides', 'Stories'];
const TITLES = [
  'A short title', 'How to deploy a complete application on a small server without losing a day', 'When one file is enough',
  'Seven large providers side by side: where we win, where we lose, and what it means for you', 'Read a slow server in ten minutes', 'The day the addresses ran out',
  'Support ends in May: move your server before', 'Your own private network on a small server', 'A backup only counts once it has been restored',
  'New rules and clearer commitments', 'The jobs that run while you sleep', 'The slow death of a domain name',
];

const NO_PICTURE = [1, 7];

/** Twelve articles over the three sections. Every third one has no picture for tablets and phones, and two have none at all. */
function sampleArticles() {
  const picture = (index, width, height) => ({ url: `/uploads/sample-${index + 1}-${width}x${height}.svg`, alternativeText: null, width, height, formats: null });
  return TITLES.map((title, index) => ({
    documentId: `sample-${index + 1}`, locale: 'en', title, slug: `sample-${index + 1}`, section: SECTIONS[index % 3], category: 'Infrastructure', author: 'KmerHosting',
    excerpt: 'Two sentences that say what the article is about. They are long enough to take two or three lines on a card.',
    readingTime: 3 + index, featured: index === 9, publishedOn: `2026-01-${String(28 - index).padStart(2, '0')}`, updatedAt: '2026-01-28T00:00:00.000Z',
    cover: NO_PICTURE.includes(index) ? null : picture(index, 1920, 1280), coverTablet: index % 3 === 2 || NO_PICTURE.includes(index) ? null : picture(index, 1600, 1200), coverMobile: index % 3 === 2 || NO_PICTURE.includes(index) ? null : picture(index, 1080, 1350),
    content: ['First part', 'Second part', 'Third part'].flatMap((heading) => [
      { type: 'heading', level: 2, children: [{ type: 'text', text: heading }] },
      { type: 'paragraph', children: [{ type: 'text', text: 'A paragraph of the check. '.repeat(20) }] },
    ]),
  }));
}

/** A picture that names its article and its size, with words near the top as the real covers have. */
function samplePicture(name, width, height) {
  const hue = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0) * 47, 0) % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="hsl(${hue} 45% 22%)"/><rect x="8" y="8" width="${width - 16}" height="${height - 16}" fill="none" stroke="hsl(${hue} 70% 65%)" stroke-width="16"/><g fill="#fff" font-family="sans-serif" font-weight="700"><text x="${width * 0.08}" y="${width * 0.24}" font-size="${width * 0.1}">${name.replace(/[^\w-]/g, '')}</text><text x="${width * 0.08}" y="${width * 0.34}" font-size="${width * 0.06}">${width} x ${height}</text></g></svg>`;
}

/**
 * A stand-in for the CMS on this computer, for the build and the checks: no secret, no real content.
 * Empty by default, so that a build never depends on what is published; with articles: true it lists
 * one article, to check that a running server replaces the empty pages of its build. With full: true
 * it lists twelve articles with drawn pictures, to look at the pages.
 */
export async function mockCms(port, { articles = false, full = false } = {}) {
  const article = {
    documentId: 'check', locale: 'en', title: 'An article of the check', slug: 'an-article-of-the-check', excerpt: 'Check', section: 'News',
    category: 'Hosting', author: 'KmerHosting', readingTime: 1, publishedOn: '2026-01-01', updatedAt: '2026-01-01T00:00:00.000Z',
    content: [{ type: 'paragraph', children: [{ type: 'text', text: 'Check' }] }],
  };
  const list = full ? sampleArticles() : articles ? [article] : [];
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const picture = full && /^\/uploads\/(.+)-(\d+)x(\d+)\.svg$/.exec(pathname);
    if (picture) {
      response.setHeader('content-type', 'image/svg+xml');
      response.end(samplePicture(picture[1], Number(picture[2]), Number(picture[3])));
      return;
    }
    response.setHeader('content-type', 'application/json');
    const answers = {
      '/_health': {},
      '/api/public-articles': { data: list },
      '/api/public-article-index': { data: list },
      '/api/public-blog-setting': { data: null },
      '/api/public-about-page': { data: null },
    };
    for (const item of list) answers[`/api/public-articles/${item.slug}`] = { data: { ...item, versions: [{ locale: 'en', slug: item.slug }] } };
    if (!(pathname in answers)) response.statusCode = 404;
    response.end(JSON.stringify(answers[pathname] ?? { data: null }));
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return server;
}

// node scripts/mock-cms.mjs <port>: with one article, until it is stopped; --full: with twelve.
if (process.argv[1] === import.meta.filename) await mockCms(Number(process.argv[2]), { articles: true, full: process.argv.includes('--full') });
