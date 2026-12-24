import { readFile, readdir } from 'node:fs/promises';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const styleDir = 'src/styles';
const sheets = (await readdir(styleDir)).filter((name) => /\.s?css$/.test(name));
const look = (await Promise.all(sheets.map((name) => readFile(`${styleDir}/${name}`, 'utf8')))).join('\n');
const files = {
  layout: await readFile('src/app/layout.tsx', 'utf8'),
  home: await readFile('src/app/page.tsx', 'utf8'),
  header: await readFile('src/components/SiteHeader.tsx', 'utf8'),
  footer: await readFile('src/components/SiteFooter.tsx', 'utf8'),
  articleCard: await readFile('src/components/ArticleCard.tsx', 'utf8'),
  styles: `${await readFile('src/app/globals.css', 'utf8')}\n${look}`,
  news: await readFile('src/app/news/page.tsx', 'utf8'),
  guides: await readFile('src/app/guides/page.tsx', 'utf8'),
};
const violations = [];

for (const dependency of ['@carbon/react', '@carbon/icons-react']) {
  if (!pkg.dependencies?.[dependency]) violations.push(`Missing Carbon dependency: ${dependency}`);
}
for (const dependency of ['tailwindcss', 'bootstrap', '@mui/material', 'antd', '@chakra-ui/react', 'lucide-react']) {
  if (pkg.dependencies?.[dependency] || pkg.devDependencies?.[dependency]) violations.push(`Parallel UI/icon dependency is not allowed on the public blog: ${dependency}`);
}
for (const required of ['@/styles/kmerhosting.css', '@carbon/styles/css/styles.css', 'CarbonExperienceProvider', 'CarbonRouteMotion', 'data-carbon-theme="g100"', 'kmerhosting-website-theme']) {
  if (!files.layout.includes(required)) violations.push(`Public layout is missing ${required}.`);
}
for (const required of ['HeaderContainer', 'HeaderMenuButton', 'HeaderName', 'HeaderNavigation', 'HeaderGlobalAction', 'SideNav', 'SkipToContent']) {
  if (!files.header.includes(required)) violations.push(`Public header is missing Carbon UI Shell primitive ${required}.`);
}
for (const required of ['Grid', 'Column', 'ClickableTile', 'ArticleCard']) {
  if (!files.home.includes(required)) violations.push(`Public homepage is missing Carbon primitive ${required}.`);
}
for (const required of ['ClickableTile', 'Tag']) {
  if (!files.articleCard.includes(required)) violations.push(`Article cards are missing Carbon primitive ${required}.`);
}
// Footer = the kmerhosting.com footer: prices in USD (no fixed XAF rate), Partners and the
// /affiliates page instead of a direct Dashboard link, no Roadmap.
for (const required of ['Theme', 'Accordion', 'TextInput', 'Button', 'System status', 'Partners', "site('/affiliates')", 'Trademark guidelines']) {
  if (!files.footer.includes(required)) violations.push(`Canonical footer is missing ${required}.`);
}
for (const outdated of ['570 XAF', '?view=affiliate', '/roadmap']) {
  if (files.footer.includes(outdated)) violations.push(`Canonical footer must not contain outdated link or text ${outdated}.`);
}
for (const token of ['var(--cds-background)', 'var(--cds-text-primary)', 'var(--cds-layer-01)', 'var(--cds-border-subtle-01)', 'prefers-reduced-motion']) {
  if (!files.styles.includes(token)) violations.push(`Public styles are missing Carbon token or accessibility rule ${token}.`);
}
for (const legacy of ['--portal-bg', '--portal-violet', '--portal-border', 'portal-content-editor.png', 'ArrowRight']) {
  const source = `${files.home}\n${files.header}\n${files.articleCard}\n${files.styles}`;
  if (source.includes(legacy)) violations.push(`Legacy public-portal artifact must not return: ${legacy}.`);
}

// KmerHosting look: self-hosted Google Sans Flex, the brand blue, and no movement on hover.
for (const required of ['#1a73e8', 'Google Sans Flex Variable', 'Roboto Mono Variable', '--kh-radius-lg']) {
  if (!files.styles.includes(required)) violations.push(`KmerHosting look is missing ${required}.`);
}
if (/font-family:[^;]*IBM Plex/i.test(files.styles)) violations.push('IBM Plex must not be used.');
for (const [, selector, body] of files.styles.matchAll(/([^{}]*:hover[^{}]*)\{([^{}]*)\}/g)) {
  if (/(?:^|[;\s])(?:transform:(?!\s*none)|scale:|translate:)/.test(body)) violations.push(`Nothing moves or scales on hover: ${selector.trim().split('\n').pop()}`);
}
for (const [name, source] of Object.entries(files)) {
  if (name === 'styles' || name === 'articleCard') continue;
  if (/\bArrow[A-Z]\w*/.test(source)) violations.push(`Use chevrons, not arrows: ${name}.`);
  if (/\p{Extended_Pictographic}/u.test(source.replace(/[©®™]/g, ''))) violations.push(`No emoji: ${name}.`);
}
for (const page of ['home', 'news', 'guides']) {
  if ((files[page].match(/<h1/g) ?? []).length !== 1) violations.push(`Exactly one h1 is expected: ${page}.`);
}

if (violations.length) {
  console.error(`Carbon public-surface audit failed:\n${violations.map((item) => `- ${item}`).join('\n')}`);
  process.exit(1);
}

console.log('Carbon public-surface audit passed. CMS/admin source is intentionally outside this audit and remains unchanged.');
