import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { isRtl, type Locale } from '@/lib/i18n';

// Titles of shared pictures in every script. The renderer of next/og joins no letters (Arabic, Hindi…)
// and its font is latin only, so these titles are drawn with Pango (inside sharp) and small Noto fonts
// (src/styles/fonts/share, one weight, usual characters only).
const folder = path.join(process.cwd(), 'src/styles/fonts/share');

const SCRIPT: Partial<Record<Locale, string>> = {
  ar: 'arabic', fa: 'arabic', ur: 'arabic', hi: 'devanagari', mr: 'devanagari', bn: 'bengali', pa: 'gurmukhi', gu: 'gujarati',
  ta: 'tamil', te: 'telugu', 'zh-Hans': 'sc', 'zh-Hant': 'tc', ja: 'jp', ko: 'kr',
};

let coverage: Promise<Record<string, [number, number][]>> | undefined;
const readCoverage = async () => {
  const saved = JSON.parse(await readFile(path.join(folder, 'coverage.json'), 'utf8')) as Record<string, string>;
  return Object.fromEntries(Object.entries(saved).map(([font, ranges]) => [font, ranges.split(',').map((range) => {
    const [first, last = first] = range.split('-').map((code) => parseInt(code, 16));
    return [first, last] as [number, number];
  })]));
};

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A white title at most `width` by `height`, or null when one of its letters is in none of the fonts. */
export async function titlePicture(title: string, locale: Locale, width: number, height: number) {
  const fonts = [SCRIPT[locale], 'latin'].filter((font) => font !== undefined);
  const known = await (coverage ??= readCoverage());
  const drawable = [...title].every((letter) => fonts.some((font) => known[font]?.some(([first, last]) => letter.codePointAt(0)! >= first && letter.codePointAt(0)! <= last)));
  if (!drawable) return null;
  // Each font file stays registered once used: the title can then mix its script with latin words.
  const family = fonts.map((font) => `KH Share ${font}`).join(', ');
  for (const font of fonts) await sharp({ text: { text: 'a', font: `KH Share ${font}`, fontfile: path.join(folder, `${font}.ttf`) } }).png().toBuffer();
  for (const size of [80, 68, 58, 50, 42]) {
    const { data, info } = await sharp({
      text: {
        text: `<span foreground="#ffffff" lang="${locale}">${escape(title)}</span>`,
        font: `${family} ${size}`,
        width,
        // In a right-to-left text, Pango's first side is already the right one.
        align: isRtl(locale) ? 'right' : 'left',
        wrap: 'word-char',
        rgba: true,
        dpi: 72,
      },
    }).png().toBuffer({ resolveWithObject: true });
    if (info.height <= height) return { input: data, width: info.width, height: info.height };
  }
  return null;
}
