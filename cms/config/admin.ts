import type { Core } from '@strapi/strapi';

const ARTICLE = 'api::article.article';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Admin => {
  // Preview (docs/ADMIN.md): the blog's address and a secret shared with it. Either unset: no Preview button.
  const clientUrl = env('CLIENT_URL', '').replace(/\/+$/, '');
  const previewSecret = env('PREVIEW_SECRET', '');
  const previewOn = Boolean(clientUrl && previewSecret);

  return {
    auth: {
      secret: env('ADMIN_JWT_SECRET')!,
    },
    apiToken: {
      salt: env('API_TOKEN_SALT')!,
    },
    transfer: {
      token: {
        salt: env('TRANSFER_TOKEN_SALT')!,
      },
    },
    secrets: {
      encryptionKey: env('ENCRYPTION_KEY')!,
    },
    // No satisfaction survey or Enterprise adverts in the editor's way (FLAG_NPS / FLAG_PROMOTE_EE bring them back).
    flags: {
      nps: env.bool('FLAG_NPS', false),
      promoteEE: env.bool('FLAG_PROMOTE_EE', false),
      docLinks: env.bool('FLAG_DOC_LINKS', true),
    },
    preview: {
      enabled: previewOn,
      config: {
        // The admin shows the blog in a frame: its origin is added to the admin's CSP frame-src.
        allowedOrigins: previewOn ? [new URL(clientUrl).origin] : [],
        // Articles only: the blog's /blog/preview checks the secret, turns on draft mode and opens the article.
        handler: (uid, { documentId, locale, status }) => {
          if (!previewOn || uid !== ARTICLE || !documentId) return null;
          const query = new URLSearchParams({ secret: previewSecret, documentId, locale: locale ?? 'en', status: status ?? 'draft' });
          return `${clientUrl}/blog/preview?${query}`;
        },
      },
    },
  };
};

export default config;
