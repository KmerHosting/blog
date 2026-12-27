import { factories } from '@strapi/strapi';
import { blogLocale, SOURCE_LOCALE } from '../../../locales';

const UID = 'api::blog-setting.blog-setting';

export default factories.createCoreController(UID, ({ strapi }) => ({
  /** The texts of one language (?locale=fr). A translation shows only once it is marked "reviewed". */
  async publicRead(ctx) {
    const locale = blogLocale(ctx.query.locale);
    if (!locale) return ctx.notFound('Unknown language');
    const data = await strapi.documents(UID).findFirst({ locale });
    if (!data || (locale !== SOURCE_LOCALE && data.translationStatus !== 'reviewed')) return { data: null };
    const { translationStatus, ...rest } = data;
    return { data: rest };
  },
}));
