import type { Core } from '@strapi/strapi';

/**
 * How the Content Manager shows Article, Page texts and About page: labels, help texts, order of the
 * fields, list columns. Written once into Strapi's own configuration (the same one that
 * "Configure the view" edits in the admin). A version number kept in the core store records that it
 * was written, so a change made later in the admin is never overwritten. Raise VERSION only when the
 * layout below changes; it is then written again, once.
 */
const VERSION = 4;

type Field = { label: string; description?: string; placeholder?: string; editable?: boolean; visible?: boolean };
type Layout = {
  fields: Record<string, Field>;
  /** Rows of the edit view: [field, width out of 12]. */
  edit: [string, number][][];
  list?: string[];
  settings?: Record<string, unknown>;
};

const TRANSLATION_STATUS: Field = {
  label: 'Statut de traduction',
  description:
    'Traductions seulement (vide en anglais). to_review : écrite par l’agent, pas encore relue. reviewed : relue — mis automatiquement à la publication d’un article.',
};

const LAYOUTS: Record<string, Layout> = {
  'api::article.article': {
    fields: {
      title: { label: 'Titre', placeholder: 'Qu’est-ce qu’un VPS ?', description: 'Le grand titre de l’article.' },
      slug: { label: 'Adresse (slug)', description: 'Fin de l’adresse : /blog/articles/<slug>. Minuscules, chiffres et tirets. Ne plus la changer une fois publié.' },
      excerpt: { label: 'Résumé', placeholder: 'Une ou deux phrases', description: 'Affiché sous le titre, sur les cartes et dans Google si la description SEO est vide.' },
      section: { label: 'Rubrique', description: 'News (actualités), Guides (tutoriels) ou Stories (récits).' },
      category: { label: 'Sujet', description: 'Le thème : il choisit aussi le service KmerHosting cité à la fin de l’article.' },
      cover: { label: 'Image PC', description: '1920 × 1280, en paysage. Grande photo en haut de l’article, utilisée partout où il n’y a pas d’autre image. Le texte alternatif se règle dans la Médiathèque.' },
      coverTablet: { label: 'Image tablette', description: '1600 × 1200. Vide : l’image PC est affichée.' },
      coverMobile: { label: 'Image mobile', description: '1080 × 1350, en hauteur. Laisser libres les 40 % du bas : le titre y est écrit. Vide : l’image PC est affichée.' },
      coverCredit: { label: 'Crédit photo', placeholder: 'Photo : Nom / Unsplash' },
      coverAlt: { label: 'Texte alternatif de l’image', description: 'Facultatif. Ce que montre l’image, dans la langue de l’article, pour les lecteurs qui ne la voient pas. Vide : le texte de la Médiathèque est utilisé.' },
      content: { label: 'Texte de l’article', description: 'Titres (H2 pour les parties), listes, liens, citations, code et photos. Les H2 forment le sommaire.' },
      author: { label: 'Auteur', placeholder: 'KmerHosting Editorial Team' },
      publishedOn: { label: 'Date de publication', description: 'Affichée sur l’article. Vide : la date de création. Ne pas changer lors d’une mise à jour.' },
      updatedOn: { label: 'Date de mise à jour', description: 'À remplir seulement quand le texte a changé. Vide : aucune mise à jour n’est affichée.' },
      readingTime: { label: 'Temps de lecture (min)' },
      featured: { label: 'À la une', description: 'Met l’article en tête de la page d’accueil.' },
      seoTitle: { label: 'Titre pour Google', description: 'Facultatif. Environ 60 caractères. Vide : le titre est utilisé.' },
      seoDescription: { label: 'Description pour Google', description: 'Facultatif. Environ 155 caractères. Vide : le résumé est utilisé.' },
      translationStatus: TRANSLATION_STATUS,
      // Written by the translation agent (date of the English text it translated). Not edited by hand.
      sourceVersion: { label: 'Version de l’original', editable: false, visible: false },
      updatedAt: { label: 'Modifié le' },
      createdAt: { label: 'Créé le' },
      publishedAt: { label: 'Publié le' },
    },
    edit: [
      [['title', 8], ['section', 4]],
      [['slug', 8], ['category', 4]],
      [['excerpt', 12]],
      [['cover', 4], ['coverTablet', 4], ['coverMobile', 4]],
      [['coverAlt', 8], ['coverCredit', 4]],
      [['content', 12]],
      [['author', 4], ['readingTime', 4], ['featured', 4]],
      [['publishedOn', 6], ['updatedOn', 6]],
      [['seoTitle', 12]],
      [['seoDescription', 12]],
      [['translationStatus', 6]],
    ],
    list: ['title', 'section', 'category', 'translationStatus', 'updatedAt'],
    settings: { mainField: 'title', defaultSortBy: 'updatedAt', defaultSortOrder: 'DESC', pageSize: 20 },
  },
  'api::blog-setting.blog-setting': {
    fields: {
      homeTitle: { label: 'Accueil — titre' },
      homeIntro: { label: 'Accueil — introduction' },
      newsTitle: { label: 'News — titre' },
      newsIntro: { label: 'News — introduction' },
      guidesTitle: { label: 'Guides — titre' },
      guidesIntro: { label: 'Guides — introduction' },
      storiesTitle: { label: 'Stories — titre' },
      storiesIntro: { label: 'Stories — introduction' },
      footerText: { label: 'Phrase du pied de page' },
      translationStatus: {
        ...TRANSLATION_STATUS,
        description: 'Traductions seulement. Une traduction n’est utilisée sur le site qu’une fois sur reviewed (pas de bouton Publier ici : choisir reviewed puis Enregistrer).',
      },
    },
    edit: [
      [['homeTitle', 4], ['homeIntro', 8]],
      [['newsTitle', 4], ['newsIntro', 8]],
      [['guidesTitle', 4], ['guidesIntro', 8]],
      [['storiesTitle', 4], ['storiesIntro', 8]],
      [['footerText', 12]],
      [['translationStatus', 6]],
    ],
  },
  'api::about-page.about-page': {
    fields: {
      title: { label: 'Titre' },
      intro: { label: 'Introduction', description: 'Affichée sous le titre.' },
      cover: { label: 'Photo', description: 'Grande photo en haut de la page.' },
      coverCredit: { label: 'Crédit photo' },
      content: { label: 'Texte' },
      translationStatus: {
        ...TRANSLATION_STATUS,
        description: 'Traductions seulement. Une traduction n’est utilisée sur le site qu’une fois sur reviewed (choisir reviewed puis Enregistrer).',
      },
    },
    edit: [[['title', 12]], [['intro', 12]], [['cover', 6], ['coverCredit', 6]], [['content', 12]], [['translationStatus', 6]]],
  },
};

type Metadata = { edit?: Record<string, unknown>; list?: Record<string, unknown> };
type Configuration = { settings: Record<string, unknown>; metadatas: Record<string, Metadata>; layouts: { list: string[]; edit: { name: string; size: number }[][] } };

/** The configuration of one content type with the layout above laid over it. */
function apply(current: Configuration, layout: Layout, attributes: Record<string, unknown>): Partial<Configuration> {
  const metadatas = { ...current.metadatas };
  for (const [name, field] of Object.entries(layout.fields)) {
    if (!(name in attributes) || !metadatas[name]) continue;
    const { label, description, placeholder, editable, visible } = field;
    const edit: Record<string, unknown> | undefined = metadatas[name].edit ? { ...metadatas[name].edit, label } : undefined;
    if (edit) {
      if (description !== undefined) edit.description = description;
      if (placeholder !== undefined) edit.placeholder = placeholder;
      if (editable !== undefined) edit.editable = editable;
      if (visible !== undefined) edit.visible = visible;
    }
    metadatas[name] = { ...metadatas[name], ...(edit ? { edit } : {}), list: { ...metadatas[name].list, label } };
  }
  const edit = layout.edit
    .map((row) => row.filter(([name]) => name in attributes).map(([name, size]) => ({ name, size })))
    .filter((row) => row.length > 0);
  // A field of the schema that the layout does not place (added later) stays, at the end.
  const placed = new Set(edit.flat().map((field) => field.name));
  const hidden = new Set(Object.entries(layout.fields).filter(([, field]) => field.visible === false).map(([name]) => name));
  const rest = current.layouts.edit.flat().filter((field) => !placed.has(field.name) && !hidden.has(field.name));
  if (rest.length) edit.push(...rest.map((field) => [field]));
  const list = layout.list?.filter((name) => name in attributes);
  return {
    settings: { ...current.settings, ...layout.settings },
    metadatas,
    layouts: { ...current.layouts, edit, ...(list?.length ? { list } : {}) },
  };
}

export async function configureContentManager(strapi: Core.Strapi) {
  const store = strapi.store({ type: 'plugin', name: 'kmerhosting-blog', key: 'cm-layout' });
  const saved = (await store.get()) as { version?: number } | null;
  if ((saved?.version ?? 0) >= VERSION) return;
  const contentTypes = strapi.plugin('content-manager').service('content-types');
  for (const [uid, layout] of Object.entries(LAYOUTS)) {
    const model = strapi.contentTypes[uid as keyof typeof strapi.contentTypes];
    if (!model) continue;
    const current = (await contentTypes.findConfiguration({ uid })) as Configuration;
    await contentTypes.updateConfiguration({ uid }, apply(current, layout, model.attributes));
  }
  await store.set({ value: { version: VERSION, appliedAt: new Date().toISOString() } });
  strapi.log.info(`[kmerhosting-blog] Content Manager layout v${VERSION} written`);
}
