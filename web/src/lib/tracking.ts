/**
 * Names of the controls of the blog for the usage statistics. /visits.js (main website) reads these
 * attributes, and only once the reader has allowed audience measurement: the name of the control, its
 * place, nothing else. No text, address or value is ever read.
 *
 * Every button, link, tab or field of the blog has either {...control('<name>')} or data-kh-notrack:
 * scripts/check-tracking.mjs fails otherwise, and writes the register docs/tracking-registry.json.
 */
export const CONTROLS = {
  'site.skip': 'Skip to the content',
  'site.home': 'Logo, to the first page',
  'site.section': 'News, Guides, Stories or About',
  'site.feed': 'RSS feed',
  'site.main': 'To kmerhosting.com',
  'site.legal': 'Privacy, terms or cookie policy',
  'site.cookies': 'Manage cookies',
  'theme.toggle': 'Light or dark theme',
  'language.open': 'Opens or closes the language menu',
  'language.choose': 'Chooses a language',
  'language.suggested': 'Takes the language offered by the card',
  'language.dismiss': 'Closes the card that offers a language',
  'article.open': 'Opens an article from a list',
  'article.all': 'All the articles of a section',
  'article.language': 'The same article in another language',
  'article.toc': 'Goes to a part of the article',
  'article.toc_toggle': 'Opens or closes the contents',
  'article.copy_code': 'Copies an example',
  'article.link': 'A link of the text, to another site',
  'article.link.article': 'A link of the text, to another article',
  'article.link.docs': 'A link of the text, to the documentation',
  'article.link.site': 'A link of the text, to a page of kmerhosting.com',
  'article.share': 'Opens or closes the share links',
  'article.share_on': 'Shares on a network or by email',
  'article.copy_link': 'Copies the address of the article',
  'article.follow': 'A social account of KmerHosting',
  'guide.primary_order': 'Order button or link of a guide (article_cta)',
  'guide.migration': 'Migration request of a guide (article_cta)',
  'carousel.previous': 'Previous article',
  'carousel.next': 'Next article',
  'carousel.pause': 'Stops or starts the movement',
  'carousel.step': 'Goes to one of the featured articles',
  'status.home': 'To the first page, from an error page',
  'status.retry': 'Loads the page again',
  'status.support': 'Opens the support choices',
  'status.contact': 'Email, chat or WhatsApp',
} as const;

/** Places the statistics accept. */
type Placement = 'header' | 'menu' | 'hero' | 'top' | 'middle' | 'end' | 'sidebar' | 'footer' | 'card' | 'list' | 'dialog' | 'banner' | 'inline';

export const control = (name: keyof typeof CONTROLS, placement: Placement) => ({ 'data-kh-track': name, 'data-kh-placement': placement });

/** An order or migration link of a guide: its own event, with the public code of the plan when the address names one. */
export function cta(kind: 'order' | 'migrate', url: string, placement: Placement) {
  const plan = /[?&]plan=([a-z0-9-]{1,40})(?:[&#]|$)/.exec(url)?.[1];
  return {
    ...control(kind === 'order' ? 'guide.primary_order' : 'guide.migration', placement),
    'data-kh-event': 'article_cta',
    ...(plan ? { 'data-kh-plan': plan } : {}),
  };
}

/** Name of a link of the text, by the kind of page it opens. */
export function linkControl(url: string) {
  const path = /^(?:https:\/\/kmerhosting\.com)?(\/(?!\/)[^?#]*)/.exec(url)?.[1];
  if (url.startsWith('#')) return control('article.toc', 'inline');
  if (path === undefined) return control('article.link', 'inline');
  return control(/^(\/[A-Za-z-]+)?\/blog(\/|$)/.test(path) ? 'article.link.article' : /^\/docs(\/|$)/.test(path) ? 'article.link.docs' : 'article.link.site', 'inline');
}
