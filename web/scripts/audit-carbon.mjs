import { readFile } from 'node:fs/promises';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const files = {
  layout: await readFile('src/app/layout.tsx', 'utf8'),
  home: await readFile('src/app/page.tsx', 'utf8'),
  header: await readFile('src/components/SiteHeader.tsx', 'utf8'),
  experience: await readFile('src/components/CarbonExperience.tsx', 'utf8'),
  styles: await readFile('src/app/globals.css', 'utf8'),
};
const violations = [];

for (const dependency of ['@carbon/react', '@carbon/icons-react']) {
  if (!pkg.dependencies?.[dependency]) violations.push(`Missing Carbon dependency: ${dependency}`);
}
for (const dependency of ['tailwindcss', 'bootstrap', '@mui/material', 'antd', '@chakra-ui/react', 'lucide-react']) {
  if (pkg.dependencies?.[dependency] || pkg.devDependencies?.[dependency]) violations.push(`Parallel UI/icon dependency is not allowed on the public blog: ${dependency}`);
}
for (const required of ['@carbon/styles/css/styles.css', 'CarbonExperienceProvider', 'CarbonRouteMotion']) {
  if (!files.layout.includes(required)) violations.push(`Public layout is missing ${required}.`);
}
for (const required of ['portal-header', 'portal-brand', 'portal-mobile-menu']) {
  if (!files.header.includes(required)) violations.push(`Public header is missing ${required}.`);
}
for (const required of ['portal-hero', 'portal-featured', 'portal-article-list', 'portal-topic-grid', 'portal-cta', 'portal-content-editor.png']) {
  if (!files.home.includes(required)) violations.push(`Public portal is missing ${required}.`);
}
for (const required of ['GlobalTheme', "theme: 'white'"]) {
  if (!files.experience.includes(required)) violations.push(`Public theme is missing ${required}.`);
}
for (const token of ['--portal-bg', '--portal-violet', '--portal-border', 'prefers-reduced-motion']) {
  if (!files.styles.includes(token)) violations.push(`Public styles are missing ${token}.`);
}

if (violations.length) {
  console.error(`Public portal audit failed:\n${violations.map((item) => `- ${item}`).join('\n')}`);
  process.exit(1);
}

console.log('Public portal audit passed. CMS/admin source is intentionally outside this audit and remains unchanged.');
