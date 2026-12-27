/**
 * The languages of the blog: the same 26 as kmerhosting.com, English first (the source and default
 * locale). Keep this list in step with web/src/lib/i18n.ts.
 */
export const LOCALES = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'French' },
  { code: 'es', name: 'Spanish' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'de', name: 'German' },
  { code: 'zh-Hans', name: 'Chinese (Simplified)' },
  { code: 'zh-Hant', name: 'Chinese (Traditional)' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'bn', name: 'Bengali' },
  { code: 'id', name: 'Indonesian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ru', name: 'Russian' },
  { code: 'it', name: 'Italian' },
  { code: 'ko', name: 'Korean' },
  { code: 'tr', name: 'Turkish' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'ur', name: 'Urdu' },
  { code: 'nl', name: 'Dutch' },
  { code: 'pl', name: 'Polish' },
  { code: 'fa', name: 'Persian' },
  { code: 'ta', name: 'Tamil' },
  { code: 'te', name: 'Telugu' },
  { code: 'mr', name: 'Marathi' },
  { code: 'gu', name: 'Gujarati' },
  { code: 'pa', name: 'Punjabi' },
] as const;

export const SOURCE_LOCALE = 'en';
const CODES = new Set<string>(LOCALES.map((locale) => locale.code));

/** A locale of the blog, from a query value; English when none is given; null when unknown. */
export function blogLocale(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return SOURCE_LOCALE;
  return typeof value === 'string' && CODES.has(value) ? value : null;
}

/** A locale other than English that a translation can be written in. */
export const isTargetLocale = (value: unknown): value is string =>
  typeof value === 'string' && value !== SOURCE_LOCALE && CODES.has(value);
