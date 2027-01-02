// node --test scripts/search.test.mjs : what the search of the blog finds, in which order, and what its file holds.
// fixtures/articles.json: titles and summaries of the published articles, as kmerhosting.com shows them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({
  resolve: (name, context, next) => {
    if (name.startsWith('@/')) return next(new URL(`../src/${name.slice(2)}${name.endsWith('.json') ? '' : '.ts'}`, import.meta.url).href, context);
    return next(/^next\/\w+$/.test(name) ? `${name}.js` : name, context);
  },
  load: (url, context, next) => (url.endsWith('.json') ? { format: 'module', source: `export default ${readFileSync(new URL(url), 'utf8')}`, shortCircuit: true } : next(url, context)),
});
const { canSearch, fold, prepare, search } = await import('../src/lib/search.ts');
const { buildIndex } = await import('../src/lib/search-index.ts');
const { messages } = await import('../src/lib/messages.ts');
const { coverText } = await import('../src/lib/media.ts');

const published = JSON.parse(readFileSync(new URL('fixtures/articles.json', import.meta.url), 'utf8'));
const engine = (locale, articles = published[locale]) => prepare(buildIndex(locale, articles, messages(locale), null));
const slugs = (found) => found.results.map(({ doc }) => doc.u.split('/').pop());
const shown = (pieces) => pieces.map(({ text }) => text).join('');
const text = (value) => ({ type: 'text', text: value });
const article = (over) => ({ documentId: over.slug, title: 'A title', excerpt: 'A summary', section: 'Guides', content: [], ...over });

test('the expected article is in the first three', () => {
  for (const [locale, query, slug] of [
    ['en', 'php mysql', 'how-to-deploy-a-php-and-mysql-website-on-directadmin'],
    ['en', 'phpmyadmin', 'how-to-import-a-mysql-database-using-phpmyadmin'],
    ['en', 'DirectAdmin cPanel', 'directadmin-vs-cpanel-which-one-should-you-choose'],
    ['en', 'Vite', 'how-to-deploy-a-vite-project-without-a-vps'],
    ['en', 'JetBackup', 'how-to-restore-a-website-with-jetbackup'],
    ['en', 'move from cpanel', 'how-to-move-from-cpanel-to-directadmin'],
    ['fr', 'hebergement', 'hebergement-mutualise-ou-vps-petits-sites'],
    ['fr', 'HÉBERGEMENT mutualisé', 'hebergement-mutualise-ou-vps-petits-sites'],
    ['fr', 'Vite', 'deployer-un-projet-vite-sans-vps'],
    ['fr', "l'hébergement PHP", 'meilleur-hebergement-petites-applications-php'],
    ['zh-Hans', '免费域名', 'how-to-host-a-website-with-a-free-domain'],
    ['zh-Hans', '备份', 'backup-counts-when-restored'],
    ['ja', 'ドメイン 接続', 'how-to-connect-a-domain-to-your-website'],
    ['ja', 'バックアップは復元', 'backup-counts-when-restored'],
    ['ja', '共有ホスティング', 'how-to-host-a-react-website-on-shared-hosting'],
    ['ar', 'الموت البطيء لاسم النطاق', 'what-happens-when-a-domain-expires'],
    ['ar', 'استضافة مشتركة', 'how-to-host-a-react-website-on-shared-hosting'],
    ['ar', 'الإستضافة المشتركة', 'shared-hosting-vs-vps-for-small-websites'],
  ]) {
    const found = slugs(search(engine(locale), query)).slice(0, 3);
    assert.ok(found.includes(slug), `${query} (${locale}): ${found.join(', ')}`);
  }
});

test('免费 VPS finds pages that have both words', () => {
  const found = search(engine('zh-Hans'), '免费 VPS');
  assert.ok(found.total > 0);
  for (const { doc } of found.results) assert.match(`${doc.t} ${doc.x}`, /免费[^]*VPS|VPS[^]*免费/);
});

test('every title finds its own article first', () => {
  for (const [locale, articles] of Object.entries(published)) {
    const index = engine(locale);
    for (const { title, slug } of articles) assert.equal(slugs(search(index, title))[0], slug, `${title} (${locale})`);
  }
});

test('title, then headings, then summary, then text', () => {
  const index = engine('en', [
    article({ slug: 'text', content: [{ type: 'paragraph', children: [text('About redis. Redis, redis and redis again.')] }] }),
    article({ slug: 'summary', excerpt: 'All about redis' }),
    article({ slug: 'heading', content: [{ type: 'heading', level: 2, children: [text('Install Redis')] }] }),
    article({ slug: 'words', title: 'Cache pages with a Redis server' }),
    article({ slug: 'exact', title: 'Redis server' }),
  ]);
  const found = search(index, 'redis');
  assert.deepEqual(slugs(found).slice(-3), ['heading', 'summary', 'text']);
  // A part of an article is opened at its heading.
  assert.equal(found.results[2].url, '/blog/articles/heading#install-redis');
  assert.deepEqual(slugs(search(index, 'server redis')), ['exact', 'words']);
  assert.equal(slugs(search(index, 'redis server'))[0], 'exact');
});

test('names and versions are kept whole', () => {
  const titles = { plus: 'Compile C++ on a VPS', sharp: 'Run C# on Linux', c: 'The C language', com: 'Choose a .com name', old: 'PHP 8.35 notes', php: 'PHP 8.3 settings', dns: 'DNS in short', node: 'Deploy node.js' };
  const index = engine('en', Object.entries(titles).map(([slug, title]) => article({ slug, title })));
  for (const [query, expected] of [['c++', ['plus']], ['C#', ['sharp']], ['.com', ['com']], ['php 8.3', ['php']], ['dns', ['dns']], ['node.js', ['node']]]) assert.deepEqual(slugs(search(index, query)), expected, query);
});

test('accents, letters and digits written in several ways', () => {
  for (const [a, b] of [['Œuvre ÉTÉ', 'oeuvre ete'], ['İstanbul ılık', 'istanbul ilik'], ['đường', 'duong'], ['إدارة', 'ادارة'], ['٢٠٢٧', '2027'], ['ＶＰＳ', 'vps'], ['कि', 'कि']]) assert.equal(fold(a), fold(b));
  assert.notEqual(fold('कि'), fold('क'));
  assert.equal(canSearch('a'), false);
  assert.equal(canSearch('域'), true);
});

test('markup stays text, and only the words are highlighted', () => {
  const nasty = '<img src=x onerror=alert(1)> & "quotes" redis';
  const [result] = search(engine('en', [article({ slug: 'a', title: nasty, excerpt: nasty })]), 'redis').results;
  assert.equal(shown(result.title), nasty);
  assert.deepEqual(result.title.filter(({ hit }) => hit), [{ text: 'redis', hit: true }]);
  for (const query of ['(', '\\', '.*', '[a', '$&', '   ', '++']) assert.doesNotThrow(() => search(engine('en'), query));
});

test('the highlight falls on the right letters after an accent or a wide letter', () => {
  const [result] = search(engine('fr', [article({ slug: 'a', title: 'Straße, œuvre et hébergement 😀 redis' })]), 'hebergement redis').results;
  assert.deepEqual(result.title.filter(({ hit }) => hit).map((piece) => piece.text), ['hébergement', 'redis']);
});

test('201 articles of one language are all found', () => {
  const many = Array.from({ length: 201 }, (_, index) => article({ slug: `a-${index}`, title: `Common title ${index}` }));
  const index = engine('en', many);
  assert.equal(search(index, 'common').total, 201);
  assert.equal(slugs(search(index, 'common 200'))[0], 'a-200');
});

test('the file holds the public fields only, once per article', () => {
  const secret = { translationStatus: 'to_review', sourceVersion: 'hidden-value', author: 'hidden-value', seoTitle: 'hidden-value', cover: { url: 'hidden-value' } };
  const index = buildIndex('fr', [article({ slug: 'old', documentId: 'same', ...secret }), article({ slug: 'new', documentId: 'same', ...secret })], messages('fr'), null);
  assert.deepEqual(index.docs.map(({ u }) => u), ['/fr/blog/articles/new', '/fr/blog/news', '/fr/blog/guides', '/fr/blog/stories']);
  assert.doesNotMatch(JSON.stringify(index), /hidden-value|same/);
  for (const doc of index.docs) assert.ok(Object.keys(doc).every((key) => 'utxshb'.includes(key)));
});

test('text of lists, tables and examples', () => {
  const [doc] = buildIndex('en', [article({ slug: 'a', content: [
    { type: 'list', format: 'unordered', children: [{ type: 'list-item', children: [text('one')] }, { type: 'list-item', children: [text('two')] }] },
    { type: 'paragraph', children: [text('| Plan | Price |\n|---|---|\n| Tiny | $2 |')] },
    { type: 'code', children: [text(`systemctl restart nginx\n${'x'.repeat(1000)}`)] },
  ] })], messages('en'), null).docs;
  assert.match(doc.b, /^one two Plan Price Tiny \$2 systemctl restart nginx x+$/);
  assert.ok(doc.b.length < 450);
});

test('text of the pictures', () => {
  const cover = { alternativeText: 'A server' };
  assert.deepEqual(coverText({ title: 'T', cover, coverAlt: 'Un serveur' }, 'fr'), { alt: 'Un serveur' });
  assert.deepEqual(coverText({ title: 'T', cover, coverAlt: ' ' }, 'fr'), { alt: 'A server', altLang: 'en' });
  assert.deepEqual(coverText({ title: 'T', cover }, 'en'), { alt: 'A server' });
  assert.deepEqual(coverText({ title: 'A server!', cover }, 'en'), { alt: '' });
});
