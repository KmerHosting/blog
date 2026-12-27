import type { Core } from '@strapi/strapi';
import { configureContentManager } from './content-manager-layout';
import { LOCALES, SOURCE_LOCALE } from './locales';

const ARTICLE = 'api::article.article';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    // Publishing a translation in the admin is the review: the published version is marked
    // "reviewed". Translations are only ever written as drafts (see docs/TRANSLATING.md).
    strapi.documents.use(async (context, next) => {
      const { uid, action, params } = context as { uid: string; action: string; params: { documentId?: string; locale?: unknown } };
      if (uid === ARTICLE && action === 'publish' && params.documentId && typeof params.locale === 'string' && params.locale !== SOURCE_LOCALE) {
        await strapi.documents(ARTICLE).update({ documentId: params.documentId, locale: params.locale, data: { translationStatus: 'reviewed' } as never });
      }
      return next();
    });
  },
  // Articles and page texts live in the database only. Nothing is created or published at start;
  // only the languages of the blog are added when one is missing, and the admin's editing layout is
  // written once (see content-manager-layout.ts).
  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    const locales = strapi.plugin('i18n').service('locales');
    for (const { code, name } of LOCALES) {
      if (!(await locales.findByCode(code))) await locales.create({ code, name: `${name} (${code})` });
    }
    await configureContentManager(strapi);
  },
};
