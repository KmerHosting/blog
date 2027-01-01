import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { isRtl, isTargetLocale, SOURCE, type Locale } from '@/lib/i18n';
import { hasCover } from '@/lib/media';
import { messages } from '@/lib/messages';
import { titlePicture } from '@/lib/share-title';
import { blogPath } from '@/lib/site';
import { getAbout, getArticle, getListing, getPageTexts, sectionOf, type MediaFile } from '@/lib/strapi';

// The picture shown when a page is shared: photo, title and logo, 1200 x 630 (Facebook, LinkedIn,
// X, WhatsApp). JPEG, because WhatsApp skips heavy pictures. /blog/share/<article address>.jpg, with
// ?lang=fr for a translated page (the article address is then the translated one).
const SIZE = { width: 1200, height: 630 };
const DRAWABLE = /^[\u0020-\u007e\u00a0-\u00ff\u2010-\u2027\u2030-\u203a\u20ac]*$/u;
const STRAPI_URL = process.env.STRAPI_INTERNAL_URL ?? 'http://127.0.0.1:1337';
const root = process.cwd();
// Fixed weights made from google-sans-flex-latin-wght-normal.woff2: the renderer reads neither woff2 nor variable fonts.
const font = (weight: 500 | 600) => readFile(path.join(root, `src/styles/fonts/google-sans-flex-latin-${weight}-normal.woff`));

async function page(name: string, locale: Locale): Promise<{ title: string; cover?: MediaFile | null } | null> {
  const section = { news: 'News', guides: 'Guides', stories: 'Stories' }[name];
  if (name === 'about') {
    const about = await getAbout(locale);
    return { title: about?.title ?? messages(locale).aboutTitle, cover: about?.cover };
  }
  if (name === 'home' || section) {
    const [articles, texts] = await Promise.all([getListing(locale), getPageTexts(locale)]);
    const list = section ? articles.filter((article) => sectionOf(article) === section) : articles;
    const cover = (list.find((article) => article.featured) ?? list[0])?.cover;
    return { title: section ? texts[`${name}Title` as 'newsTitle'] : texts.homeTitle, cover };
  }
  return getArticle(locale, name);
}

async function background(cover?: MediaFile | null) {
  const file = /\/uploads\/[^?#]+$/.exec(cover?.formats?.xlarge?.url ?? cover?.url ?? '')?.[0];
  const response = file ? await fetch(STRAPI_URL + file).catch(() => null) : null;
  if (!response?.ok) return sharp({ create: { ...SIZE, channels: 3, background: '#161616' } });
  return sharp(Buffer.from(await response.arrayBuffer())).resize(SIZE.width, SIZE.height, { fit: 'cover' });
}

const SHADE = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${SIZE.height}">
  <linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-opacity=".92"/><stop offset=".45" stop-opacity=".62"/><stop offset="1" stop-opacity=".18"/></linearGradient>
  <rect width="100%" height="100%" fill="url(#g)"/></svg>`);

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const lang = new URL(request.url).searchParams.get('lang');
  const locale: Locale = isTargetLocale(lang) ? lang : SOURCE;
  const content = name.endsWith('.jpg') ? await page(name.slice(0, -4), locale) : null;
  if (!content) return new Response('Not Found', { status: 404 });

  const logo = await sharp(path.join(root, 'public/blog/brand/logo-white-transparent.png')).trim().resize({ height: 56 }).png().toBuffer();
  // The picture font has latin letters only: a title in another script is left out when a photo says the
  // subject. Without a photo the title is the picture, so it is drawn with the font of its script.
  const title = DRAWABLE.test(content.title) ? content.title : '';
  const drawn = title || hasCover(content) ? null : await titlePicture(content.title, locale, SIZE.width - 2 * 64, 330);
  const side = drawn && isRtl(locale) ? 'flex-end' : 'flex-start';
  const long = title.length;
  const text = new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '56px 64px', color: '#fff', fontFamily: 'Google Sans Flex', fontWeight: 500 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${logo.toString('base64')}`} alt="" height={56} style={{ alignSelf: side }} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: long > 55 ? 60 : long > 32 ? 72 : 88, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.12, textWrap: 'balance' }}>{title}</div>
          <div style={{ display: 'flex', alignSelf: side, marginTop: 28, fontSize: 32, color: 'rgba(255,255,255,0.86)' }}>{`kmerhosting.com${blogPath(locale)}`}</div>
        </div>
      </div>
    ),
    {
      ...SIZE,
      fonts: [
        { name: 'Google Sans Flex', data: await font(500), weight: 500 },
        { name: 'Google Sans Flex', data: await font(600), weight: 600 },
      ],
    },
  );
  const picture = await (await background(content.cover))
    .composite([
      { input: SHADE },
      { input: Buffer.from(await text.arrayBuffer()) },
      // Its last line stands just above the address.
      ...(drawn ? [{ input: drawn.input, top: 500 - drawn.height, left: side === 'flex-end' ? SIZE.width - 64 - drawn.width : 64 }] : []),
    ])
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(picture), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' },
  });
}
