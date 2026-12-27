// No "auth: false": every route needs an API token (Settings > API Tokens), see docs/TRANSLATING.md.
export default {
  type: 'content-api',
  routes: [
    { method: 'GET', path: '/translation/:locale/articles', handler: 'translation.listArticles' },
    { method: 'GET', path: '/translation/:locale/articles/:documentId', handler: 'translation.readArticle' },
    { method: 'PUT', path: '/translation/:locale/articles/:documentId', handler: 'translation.writeArticle' },
    { method: 'GET', path: '/translation/:locale/:single', handler: 'translation.readSingle' },
    { method: 'PUT', path: '/translation/:locale/:single', handler: 'translation.writeSingle' },
  ],
};
