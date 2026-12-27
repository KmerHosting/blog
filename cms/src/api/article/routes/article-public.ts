export default {
  routes: [
    { method: 'GET', path: '/public-articles', handler: 'article.publicList', config: { auth: false } },
    { method: 'GET', path: '/public-article-index', handler: 'article.publicIndex', config: { auth: false } },
    { method: 'GET', path: '/public-articles/:slug', handler: 'article.publicBySlug', config: { auth: false } },
    // No API token, but the blog's shared preview secret (header x-preview-secret), checked in the controller.
    { method: 'GET', path: '/preview-article', handler: 'article.previewArticle', config: { auth: false } },
  ],
};
