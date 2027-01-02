// node --test scripts/links.test.mjs : addresses of article links, their statistics names and the keys of the guides.
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (name, context, next) => name.startsWith('@/') ? next(new URL(`../src/${name.slice(2)}.ts`, import.meta.url).href, context) : next(name, context),
});
const { actionOf, localizeUrl } = await import('../src/lib/links.ts');
const { cta, linkControl } = await import('../src/lib/tracking.ts');
const { articleKey } = await import('../src/lib/article-key.ts');

const index = [
  { documentId: 'a', locale: 'en', slug: 'how-to-connect-a-domain-to-your-website' },
  { documentId: 'a', locale: 'fr', slug: 'connecter-un-domaine' },
];

test('links follow the language of the reader', () => {
  const site = 'https://kmerhosting.com';
  for (const [from, locale, to] of [
    [`${site}/docs/services/shared-hosting#choose-a-plan`, 'fr', `${site}/docs/fr/services/shared-hosting#choose-a-plan`],
    [`${site}/docs/services/shared-hosting`, 'fa', `${site}/docs/services/shared-hosting`],
    [`${site}/docs/services/shared-hosting`, 'en', `${site}/docs/services/shared-hosting`],
    [`${site}/migrate`, 'zh-Hant', `${site}/zh-Hant/migrate`],
    [`${site}/fr/migrate`, 'fr', `${site}/fr/migrate`],
    [`${site}/blog/articles/how-to-connect-a-domain-to-your-website`, 'fr', `${site}/fr/blog/articles/connecter-un-domaine`],
    [`${site}/blog/articles/how-to-connect-a-domain-to-your-website`, 'ja', `${site}/blog/articles/how-to-connect-a-domain-to-your-website`],
    ['https://dash.kmerhosting.com/?view=shared-hosting&plan=da-starter', 'fr', 'https://dash.kmerhosting.com/?view=shared-hosting&plan=da-starter'],
    ['https://example.com/docs/a', 'fr', 'https://example.com/docs/a'],
    ['#part', 'fr', '#part'],
  ]) assert.equal(localizeUrl(from, locale, index), to, `${from} in ${locale}`);
});

test('order and migration links become buttons, the others do not', () => {
  assert.equal(actionOf('https://dash.kmerhosting.com/?view=shared-hosting&plan=da-starter'), 'order');
  assert.equal(actionOf('https://kmerhosting.com/migrate'), 'migrate');
  for (const url of ['https://dash.kmerhosting.com.example.com/', 'https://kmerhosting.com/migrated', 'https://kmerhosting.com/pricing', 'mailto:a@example.com']) assert.equal(actionOf(url), null, url);
});

test('names for the statistics', () => {
  assert.equal(cta('order', 'https://dash.kmerhosting.com/?view=shared-hosting&plan=da-starter&months=12', 'top')['data-kh-plan'], 'da-starter');
  assert.equal(cta('migrate', 'https://kmerhosting.com/migrate', 'end')['data-kh-plan'], undefined);
  const name = (url) => linkControl(url)['data-kh-track'];
  assert.equal(name('https://kmerhosting.com/blog/articles/a'), 'article.link.article');
  assert.equal(name('https://kmerhosting.com/docs'), 'article.link.docs');
  assert.equal(name('/pricing'), 'article.link.site');
  assert.equal(name('//example.com/docs'), 'article.link');
  assert.equal(name('https://example.com'), 'article.link');
});

test('an article has the same key in every language', () => {
  assert.equal(articleKey({ slug: 'connecter-un-domaine', versions: index }), 'da-b07');
  // Any other article: the start of the hash of its CMS identifier, whatever its language or address.
  for (const slug of ['something-else', 'autre-chose', 'constructor']) assert.equal(articleKey({ documentId: 'abc', slug, versions: [] }), 'a-ba7816bf');
  assert.equal(articleKey({ slug: 'something-else', versions: [] }), 'other');
});
