// Every control of the blog is named for the usage statistics, or excluded on purpose (src/lib/tracking.ts).
//   node scripts/check-tracking.mjs           fails on a control that is neither, and on an old register
//   node scripts/check-tracking.mjs --write   writes the register, ../docs/tracking-registry.json
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = path.join(import.meta.dirname, '..');
const register = path.join(root, '../docs/tracking-registry.json');
/** Elements and Carbon components that a reader can activate. */
const CONTROL = new Set([
  'a', 'button', 'input', 'select', 'textarea', 'summary', 'Link', 'NextLink', 'Button', 'IconButton', 'CopyButton', 'AccordionItem', 'Tab', 'Toggle', 'Checkbox',
  'RadioButton', 'Select', 'Dropdown', 'ComboBox', 'TextInput', 'TextArea', 'Search', 'ClickableTile', 'HeaderName', 'HeaderMenuItem', 'HeaderMenuButton',
  'HeaderGlobalAction', 'SkipToContent', 'OverflowMenu', 'OverflowMenuItem', 'MenuItem', 'Pagination', 'SwitcherItem', 'SideNavLink',
]);
const HELPERS = new Set(['control', 'cta', 'linkControl']);
const KEY = /^[a-z0-9]+([._-][a-z0-9]+)*$/;

const parse = (file) => ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
const files = readdirSync(path.join(root, 'src'), { recursive: true }).filter((file) => /\.tsx?$/.test(file)).map((file) => path.join(root, 'src', file));
const problems = [];
const used = new Map();
const zones = new Set();
const excluded = [];
const controls = {};

function callsIn(node, found = []) {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && HELPERS.has(node.expression.text)) found.push(node);
  ts.forEachChild(node, (child) => { callsIn(child, found); });
  return found;
}

for (const file of files) {
  const source = parse(file);
  const name = path.relative(path.join(root, 'src'), file);
  const visit = (node) => {
    if (name === 'lib/tracking.ts' && ts.isVariableDeclaration(node) && node.name.getText() === 'CONTROLS') {
      for (const item of node.initializer.expression.properties) controls[item.name.text] = item.initializer.text;
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'control' && name !== 'lib/tracking.ts') {
      const [key] = node.arguments;
      if (!key || !ts.isStringLiteral(key)) problems.push(`${name}: control() needs its name written in full`);
      else used.set(key.text, (used.get(key.text) ?? new Set()).add(name));
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      const attributes = node.attributes.properties;
      const named = attributes.some((item) => ts.isJsxSpreadAttribute(item) && callsIn(item).length);
      const off = attributes.some((item) => ts.isJsxAttribute(item) && item.name.getText() === 'data-kh-notrack');
      const line = `${name}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
      for (const item of attributes) {
        if (ts.isJsxAttribute(item) && item.name.getText() === 'data-kh-zone') zones.add(item.initializer.text);
        if (ts.isJsxAttribute(item) && item.name.getText() === 'data-kh-track') problems.push(`${line}: use {...control()} instead of data-kh-track`);
      }
      const clickable = CONTROL.has(tag) || attributes.some((item) => ts.isJsxAttribute(item) && ['onClick', 'role'].includes(item.name.getText()) && /onClick|button|link|tab"|menuitem/.test(item.getText()));
      if (clickable && named === off) problems.push(`${line}: <${tag}> has ${named ? 'both a name and data-kh-notrack' : 'neither a name nor data-kh-notrack'}`);
      if (off) excluded.push(`${name}: <${tag}>`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

// The names given by cta() and linkControl() are written in tracking.ts itself.
const inHelpers = readFileSync(path.join(root, 'src/lib/tracking.ts'), 'utf8').split('export const control')[1];
for (const key of Object.keys(controls)) {
  if (!KEY.test(key) || key.length > 80) problems.push(`Name not accepted by the statistics: ${key}`);
  if (!used.has(key) && !inHelpers.includes(`'${key}'`)) problems.push(`Name no longer used: ${key}`);
}
for (const zone of zones) if (!KEY.test(zone) || zone.length > 60) problems.push(`Zone not accepted by the statistics: ${zone}`);
if (problems.length) {
  console.error(`Controls and statistics:\n${problems.map((item) => `- ${item}`).join('\n')}`);
  process.exit(1);
}

const text = `${JSON.stringify({
  surface: 'blog',
  note: 'Written by web/scripts/check-tracking.mjs from web/src/lib/tracking.ts. Nothing is counted before the reader allows it.',
  routes: { home: 'First page', 'section.news': 'News', 'section.guides': 'Guides', 'section.stories': 'Stories', about: 'About', guide: 'An article' },
  controls: Object.fromEntries(Object.entries(controls).map(([key, purpose]) => [key, { purpose, in: [...(used.get(key) ?? ['components/ArticleBody.tsx'])].sort() }])),
  zones: [...zones].sort(),
  excluded: { controls: excluded.sort(), pages: ['Preview of drafts', 'Error pages (no route name)'] },
}, null, 2)}\n`;
if (process.argv.includes('--write')) writeFileSync(register, text);
else if (!existsSync(register) || readFileSync(register, 'utf8') !== text) {
  console.error('docs/tracking-registry.json is not up to date: node scripts/check-tracking.mjs --write');
  process.exit(1);
}
console.log(`${Object.keys(controls).length} named controls, ${zones.size} zones, ${excluded.length} exclusions.`);
