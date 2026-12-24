import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::blog-setting.blog-setting', ({ strapi }) => ({
  async publicRead() {
    const data = await strapi.documents('api::blog-setting.blog-setting').findFirst({});
    return { data: data ?? null };
  },
}));
