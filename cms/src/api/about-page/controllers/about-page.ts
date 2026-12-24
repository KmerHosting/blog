import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::about-page.about-page', ({ strapi }) => ({
  async publicRead() {
    const data = await strapi.documents('api::about-page.about-page').findFirst({ populate: ['cover'] });
    return { data: data ?? null };
  },
}));
