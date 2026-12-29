import http from 'node:http';

/**
 * A stand-in for the CMS on this computer, for the build and the checks: no secret, no real content.
 * Empty by default, so that a build never depends on what is published; with articles: true it lists
 * one article, to check that a running server replaces the empty pages of its build.
 */
export async function mockCms(port, { articles = false } = {}) {
  const article = {
    documentId: 'check', locale: 'en', title: 'An article of the check', slug: 'an-article-of-the-check', excerpt: 'Check', section: 'News',
    category: 'Hosting', author: 'KmerHosting', readingTime: 1, publishedOn: '2026-01-01', updatedAt: '2026-01-01T00:00:00.000Z',
    content: [{ type: 'paragraph', children: [{ type: 'text', text: 'Check' }] }],
  };
  const list = articles ? [article] : [];
  const server = http.createServer((request, response) => {
    response.setHeader('content-type', 'application/json');
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const answers = {
      '/_health': {},
      '/api/public-articles': { data: list },
      '/api/public-article-index': { data: list },
      '/api/public-blog-setting': { data: null },
      '/api/public-about-page': { data: null },
    };
    if (articles) answers[`/api/public-articles/${article.slug}`] = { data: { ...article, versions: [{ locale: 'en', slug: article.slug }] } };
    if (!(pathname in answers)) response.statusCode = 404;
    response.end(JSON.stringify(answers[pathname] ?? { data: null }));
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return server;
}

// node scripts/mock-cms.mjs <port>: with one article, until it is stopped.
if (process.argv[1] === import.meta.filename) await mockCms(Number(process.argv[2]), { articles: true });
