export default {
  routes: [
    { method: 'GET', path: '/public-articles', handler: 'article.publicList', config: { auth: false } },
    { method: 'GET', path: '/public-article-index', handler: 'article.publicIndex', config: { auth: false } },
    { method: 'GET', path: '/public-articles/:slug', handler: 'article.publicBySlug', config: { auth: false } },
  ],
};
