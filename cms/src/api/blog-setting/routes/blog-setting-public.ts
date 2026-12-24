export default {
  routes: [{ method: 'GET', path: '/public-blog-setting', handler: 'blog-setting.publicRead', config: { auth: false } }],
};
