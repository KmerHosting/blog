import logo from './extensions/kmerhosting-logo.png';

/**
 * The look of the admin: KmerHosting logo and blue, French available, and the app called
 * "KmerHosting Blog" instead of "Strapi". Read by Strapi 5 (StrapiApp.createCustomConfigurations):
 * auth.logo, menu.logo, theme.light / theme.dark (merged into the design-system themes), locales,
 * translations (merged over the built-in texts), tutorials, notifications.releases.
 * Strapi 5 has no favicon setting here: the favicon is cms/favicon.png (the KmerHosting icon),
 * served at /favicon.ico by the strapi::favicon middleware.
 */

const BRAND = 'KmerHosting Blog';

// KmerHosting blue #1A73E8, as a scale for the design system (100 = lightest tint, 700 = darkest).
const light = {
  colors: {
    primary100: '#e8f0fe',
    primary200: '#c6dafc',
    primary500: '#4c8df6',
    primary600: '#1a73e8',
    primary700: '#1557b0',
    buttonPrimary500: '#4c8df6',
    buttonPrimary600: '#1a73e8',
  },
};
// In dark mode the scale is reversed: 100 is a dark tint, 600/700 are the readable light blues.
const dark = {
  colors: {
    primary100: '#0f1d33',
    primary200: '#1d3a63',
    primary500: '#1a73e8',
    primary600: '#5e9bf7',
    primary700: '#8ab4f8',
    buttonPrimary500: '#4c8df6',
    buttonPrimary600: '#1a73e8',
  },
};

const translations = {
  en: {
    'Auth.form.welcome.title': 'Welcome to KmerHosting Blog',
    'Auth.form.welcome.subtitle': 'Log in to write, translate and publish articles',
    'Auth.form.register.subtitle': 'Your credentials are only used to log in to the KmerHosting Blog admin.',
    'app.components.LeftMenu.logo.alt': 'KmerHosting',
    'app.components.LeftMenu.navbrand.title': BRAND,
    'app.components.LeftMenu.navbrand.workplace': 'Editorial',
    'HomePage.header.subtitle': 'Write, translate and publish the KmerHosting blog',
    'Settings.permissions.users.listview.header.subtitle': 'Everyone who can open the KmerHosting Blog admin',
    // Names of the content types, in the menu and list titles.
    Article: 'Articles',
  },
  fr: {
    'Auth.form.welcome.title': 'Bienvenue sur KmerHosting Blog',
    'Auth.form.welcome.subtitle': 'Connectez-vous pour écrire, traduire et publier vos articles',
    'Auth.form.register.subtitle': "Vos identifiants servent uniquement à vous connecter à l'administration de KmerHosting Blog.",
    'app.components.LeftMenu.logo.alt': 'KmerHosting',
    'app.components.LeftMenu.navbrand.title': BRAND,
    'app.components.LeftMenu.navbrand.workplace': 'Rédaction',
    'HomePage.header.subtitle': 'Écrivez, traduisez et publiez le blog KmerHosting',
    'Settings.permissions.users.listview.header.subtitle': "Toutes les personnes qui ont accès à l'administration de KmerHosting Blog",
    Article: 'Articles',
    'Page texts': 'Textes des pages',
    'About page': 'Page À propos',
  },
};

export default {
  config: {
    auth: { logo },
    menu: { logo },
    // English is always available; French can be picked in the profile (top right > Profile > Interface language).
    locales: ['fr'],
    theme: { light, dark },
    translations,
    tutorials: false,
    notifications: { releases: false },
  },
  bootstrap() {
    // Page titles end with "| Strapi" (hard-coded in the admin): show the blog's name instead.
    const rename = () => {
      if (document.title.endsWith('| Strapi')) document.title = document.title.replace(/\| Strapi$/, `| ${BRAND}`);
      else if (document.title === 'Strapi Admin') document.title = BRAND;
    };
    rename();
    new MutationObserver(rename).observe(document.head, { subtree: true, childList: true, characterData: true });
  },
};
