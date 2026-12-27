#!/usr/bin/env node
// Helper for the agent that translates the blog. See docs/TRANSLATING.md.
//
//   BLOG_CMS_URL=http://127.0.0.1:1337 BLOG_TRANSLATION_TOKEN=... node scripts/translation.mjs <command>
//
//   status <locale>                    where each article stands in that language
//   export <locale> <folder> [--all]   writes the English text to translate (missing or outdated only, unless --all)
//   import <locale> <file.json>...     saves translated files as drafts ("to review"); never publishes
//   export-page <locale> <page-texts|about> <file.json>
//   import-page <locale> <page-texts|about> <file.json>
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const base = (process.env.BLOG_CMS_URL ?? 'http://127.0.0.1:1337').replace(/\/$/, '');
const token = process.env.BLOG_TRANSLATION_TOKEN;
if (!token) {
  console.error('BLOG_TRANSLATION_TOKEN is missing (an API token made in Strapi, see docs/TRANSLATING.md).');
  process.exit(2);
}

async function call(method, route, body) {
  const response = await fetch(`${base}/api/translation/${route}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify({ data: body }) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${method} ${route}: ${response.status} ${payload?.error?.message ?? ''}`.trim());
  return payload.data;
}

const [command, locale, ...rest] = process.argv.slice(2);
const encode = encodeURIComponent;

try {
  switch (command) {
    case 'status': {
      const rows = await call('GET', `${encode(locale)}/articles`);
      for (const row of rows) {
        const t = row.translation;
        const state = !t ? 'missing' : `${t.published ? 'published' : 'not published'}, ${t.status ?? 'no status'}${t.outdated ? ', OUTDATED' : ''}`;
        console.log(`${row.documentId}  ${row.slug}  ->  ${state}`);
      }
      break;
    }
    case 'export': {
      const [folder, all] = rest;
      if (!folder) throw new Error('export <locale> <folder> [--all]');
      await mkdir(folder, { recursive: true });
      const rows = await call('GET', `${encode(locale)}/articles`);
      let count = 0;
      for (const row of rows) {
        if (all !== '--all' && row.translation && !row.translation.outdated) continue;
        const { source, translation } = await call('GET', `${encode(locale)}/articles/${encode(row.documentId)}`);
        const file = path.join(folder, `${row.slug}.${locale}.json`);
        // The file starts as the English text: translate its values in place, then import it.
        await writeFile(file, `${JSON.stringify({ documentId: row.documentId, locale, sourceUpdatedAt: source.updatedAt, previousTranslation: translation, data: { ...source, updatedAt: undefined } }, null, 2)}\n`);
        count += 1;
        console.log(file);
      }
      console.log(`${count} file(s) to translate.`);
      break;
    }
    case 'import': {
      if (!rest.length) throw new Error('import <locale> <file.json>...');
      for (const file of rest) {
        const job = JSON.parse(await readFile(file, 'utf8'));
        if (job.locale !== locale) throw new Error(`${file} is for ${job.locale}, not ${locale}`);
        const saved = await call('PUT', `${encode(locale)}/articles/${encode(job.documentId)}`, job.data);
        console.log(`${file}: saved as a draft to review (${saved.slug})`);
      }
      break;
    }
    case 'export-page': {
      const [page, file] = rest;
      const { source } = await call('GET', `${encode(locale)}/${encode(page)}`);
      await writeFile(file, `${JSON.stringify({ locale, page, data: source }, null, 2)}\n`);
      console.log(file);
      break;
    }
    case 'import-page': {
      const [page, file] = rest;
      const job = JSON.parse(await readFile(file, 'utf8'));
      if (job.locale !== locale || job.page !== page) throw new Error(`${file} is for ${job.page} in ${job.locale}`);
      await call('PUT', `${encode(locale)}/${encode(page)}`, job.data);
      console.log(`${file}: saved, to review`);
      break;
    }
    default:
      console.error('Commands: status, export, import, export-page, import-page (see the top of this file).');
      process.exit(2);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
