#!/usr/bin/env node
// Makes the tablet and phone pictures of the articles from their PC picture (cover), once, on the
// server. See "One picture for each screen" in docs/ADMIN.md.
//
//   node scripts/screen-images.mjs preview <folder>   writes the pictures to a folder; changes nothing (CMS running)
//   node scripts/screen-images.mjs apply              puts them in the Media Library and in the articles (CMS stopped)
//
// Settings are those of the CMS: ENV_PATH, DATABASE_FILENAME, PUBLIC_DIR (deploy/systemd/cms.conf).
// Run it from the CMS folder. screen-images.json says, by English slug, which part of the cover to keep:
// x is the left edge and w the width, as fractions of the width of the cover.
//
// apply starts Strapi inside this script instead of going through the HTTP API, for two reasons. The API
// would need a new token with write access, and it can only save a draft and publish it again: that would
// put unfinished changes online and move the dates of the articles. Here the two empty fields are filled
// on every saved version (draft and published, every language) and nothing else changes: no text, no date,
// nothing published. The CMS is stopped meanwhile, because SQLite takes one writer at a time.
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const app = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(app, 'package.json'));
const sharp = require('sharp');

const ARTICLE = 'api::article.article';
const FILE = 'plugin::upload.file';
const SOURCE = 'en';
const FIELDS = { coverTablet: { kind: 'tablet', make: tablet }, coverMobile: { kind: 'mobile', make: mobile } };
const JPEG = { quality: 86, mozjpeg: true };

const crops = JSON.parse(await readFile(path.join(import.meta.dirname, 'screen-images.json'), 'utf8'));

/** The part of a picture that starts at x and is w wide (fractions of its width), full height. */
async function part(file, x, w) {
  const { width, height } = await sharp(file).metadata();
  const size = Math.min(width, Math.round(width * w));
  const left = Math.max(0, Math.min(Math.round(width * x), width - size));
  return { left, top: 0, width: size, height };
}

/** 4:3, 1600 × 1200: a 3:2 cover without a little of its sides. */
async function tablet(file, crop) {
  return sharp(file).extract(await part(file, crop.tablet.x, 8 / 9)).resize(1600, 1200, { fit: 'cover' }).jpeg(JPEG).toBuffer();
}

/**
 * 4:5, 1080 × 1350: the useful width at the top; under it the background goes on, from a blurred copy
 * of the last lines, so that the title has a quiet place. The two meet in a soft seam.
 */
async function mobile(file, crop) {
  const [W, H, SEAM, STRIP] = [1080, 1350, 90, 60];
  const area = await part(file, crop.mobile.x, crop.mobile.w);
  const height = Math.round((W * area.height) / area.width);
  const top = await sharp(file).extract(area).resize(W, height, { fit: 'fill' }).removeAlpha().png().toBuffer();
  if (height >= H) return sharp(top).extract({ left: 0, top: 0, width: W, height: H }).jpeg(JPEG).toBuffer();
  const strip = await sharp(top).extract({ left: 0, top: height - STRIP, width: W, height: STRIP }).png().toBuffer();
  const ground = await sharp(strip).resize(W, H - height + SEAM, { fit: 'fill' }).blur(36).png().toBuffer();
  const fade = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}"><linearGradient id="f" gradientUnits="userSpaceOnUse" x1="0" y1="${height - SEAM}" x2="0" y2="${height}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><rect width="100%" height="100%" fill="url(#f)"/></svg>`,
  );
  const faded = await sharp(top).ensureAlpha().composite([{ input: fade, blend: 'dest-in' }]).png().toBuffer();
  return sharp({ create: { width: W, height: H, channels: 3, background: '#0b0d12' } })
    .composite([{ input: ground, left: 0, top: height - SEAM }, { input: faded, left: 0, top: 0 }])
    .jpeg(JPEG)
    .toBuffer();
}

/** The settings file of the CMS, for the few values this script reads itself. The environment wins. */
async function setting(name, fallback) {
  if (process.env[name]) return process.env[name];
  const text = await readFile(process.env.ENV_PATH ?? path.join(app, '.env'), 'utf8').catch(() => '');
  const line = new RegExp(`^\\s*(?:export\\s+)?${name}\\s*=\\s*(.*?)\\s*$`, 'm').exec(text);
  return line ? line[1].replace(/^(["'])(.*)\1$/, '$2') : fallback;
}

/** The file on this server behind the address of a picture of the Media Library. */
async function localFile(publicDir, url) {
  const name = /^\/uploads\/([^/?#]+)$/.exec(url ?? '')?.[1];
  if (!name) return null;
  const file = path.join(publicDir, 'uploads', name);
  return (await stat(file).catch(() => null))?.isFile() ? file : null;
}

const publicDir = path.resolve(app, await setting('PUBLIC_DIR', './public'));
const cms = `http://127.0.0.1:${await setting('PORT', '1337')}`;

async function preview(folder) {
  if (!folder) throw new Error('preview <folder>');
  const response = await fetch(`${cms}/api/public-articles`);
  if (!response.ok) throw new Error(`The CMS answers ${response.status}`);
  const { data } = await response.json();
  await mkdir(folder, { recursive: true });
  for (const { slug, cover } of data) {
    const file = await localFile(publicDir, cover?.url);
    if (!crops[slug] || !file) {
      console.log(`${slug}: left out (${crops[slug] ? 'no cover file' : 'not in screen-images.json'})`);
      continue;
    }
    for (const { kind, make } of Object.values(FIELDS)) await writeFile(path.join(folder, `${slug}-${kind}.jpg`), await make(file, crops[slug]));
    console.log(`${slug}: tablet, mobile`);
  }
}

async function apply() {
  if (await fetch(`${cms}/_health`, { signal: AbortSignal.timeout(3000) }).then(() => true, () => false)) throw new Error('The CMS is running: stop it first.');
  // Never an empty database made by mistake (config/database.ts).
  process.env.DATABASE_MUST_EXIST = 'true';
  process.env.STRAPI_DISABLE_UPDATE_NOTIFICATION = 'true';
  process.env.NODE_ENV ??= 'production';
  process.chdir(app);
  const { createStrapi } = require('@strapi/strapi');
  const strapi = await createStrapi({ appDir: app, distDir: path.join(app, 'dist') }).load();
  let failed = 0;
  try {
    if (typeof strapi.db.lifecycles?.disable !== 'function') throw new Error('This version of Strapi cannot keep the dates as they are: nothing was changed.');
    const { attributes } = strapi.contentTypes[ARTICLE];
    for (const field of Object.keys(FIELDS)) if (!attributes[field]) throw new Error(`This CMS has no field ${field}: install the release that adds it first.`);
    const articles = strapi.db.query(ARTICLE);
    for (const [slug, crop] of Object.entries(crops)) {
      try {
        console.log(`${slug}: ${await fill(strapi, articles, slug, crop)}`);
      } catch (error) {
        failed += 1;
        console.error(`${slug}: FAILED, ${error.message}`);
      }
    }
  } finally {
    await strapi.destroy();
  }
  return failed;
}

async function fill(strapi, articles, slug, crop) {
  const source = (await articles.findMany({ where: { slug, locale: SOURCE }, populate: ['cover'] })).sort((a, b) => Number(Boolean(b.publishedAt)) - Number(Boolean(a.publishedAt)))[0];
  if (!source) return 'no such article, left out';
  const done = [];
  for (const [field, { kind, make }] of Object.entries(FIELDS)) {
    // Draft and published version of every language: the pictures are the same in all of them.
    const versions = await articles.findMany({ where: { documentId: source.documentId }, populate: [field] });
    const empty = versions.filter((version) => !version[field]);
    if (!empty.length) {
      done.push(`${kind} already there`);
      continue;
    }
    // A picture someone chose for the article is kept, and given to the versions without one.
    let picture = versions.find((version) => version[field])?.[field];
    if (!picture) {
      const file = await localFile(publicDir, source.cover?.url);
      if (!file) {
        done.push(`${kind} left out (no cover file)`);
        continue;
      }
      picture = await upload(strapi, `${slug}-${kind}.jpg`, await make(file, crop), source.cover);
    }
    // Strapi's own update would move updatedAt, and the translations would then all look outdated.
    strapi.db.lifecycles.disable();
    try {
      for (const { id } of empty) await articles.update({ where: { id }, data: { [field]: picture.id } });
    } finally {
      strapi.db.lifecycles.enable();
    }
    done.push(`${kind} on ${empty.length} of ${versions.length} versions`);
  }
  return done.join(', ');
}

/** Adds a picture to the Media Library, or finds the one of an earlier run that was interrupted. */
async function upload(strapi, name, buffer, cover) {
  const before = await strapi.db.query(FILE).findOne({ where: { name } });
  if (before) return before;
  const filepath = path.join(os.tmpdir(), `${process.pid}-${name}`);
  await writeFile(filepath, buffer);
  try {
    const [saved] = await strapi.plugin('upload').service('upload').upload({
      data: { fileInfo: { name, alternativeText: cover.alternativeText ?? null, caption: null } },
      files: { filepath, originalFilename: name, mimetype: 'image/jpeg', size: buffer.length },
    });
    return saved;
  } finally {
    await rm(filepath, { force: true });
  }
}

const [command, folder] = process.argv.slice(2);
try {
  if (command === 'preview') await preview(folder);
  else if (command === 'apply') process.exitCode = (await apply()) ? 1 : 0;
  else throw new Error('Usage: screen-images.mjs preview <folder> | apply');
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
// Strapi can leave a timer behind: the work is done, or has failed, by now.
process.exit();
