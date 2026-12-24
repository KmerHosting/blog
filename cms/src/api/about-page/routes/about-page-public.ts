export default {
  routes: [{ method: 'GET', path: '/public-about-page', handler: 'about-page.publicRead', config: { auth: false } }],
};
