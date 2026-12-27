/**
 * Languages of the blog: the 26 languages of kmerhosting.com (keep in step with cms/src/locales.ts).
 * English is the source, at /blog. Every other language is at /<code>/blog.
 */
export const LOCALES = [
  'en', 'fr', 'es', 'pt', 'de', 'zh-Hans', 'zh-Hant', 'ar', 'hi', 'bn', 'id', 'ja', 'ru', 'it',
  'ko', 'tr', 'vi', 'ur', 'nl', 'pl', 'fa', 'ta', 'te', 'mr', 'gu', 'pa',
] as const;
export type Locale = (typeof LOCALES)[number];
export const SOURCE: Locale = 'en';

const SET = new Set<string>(LOCALES);
export const isLocale = (value: unknown): value is Locale => typeof value === 'string' && SET.has(value);
/** A language other than English, as it appears in an address (/fr/blog). */
export const isTargetLocale = (value: unknown): value is Locale => isLocale(value) && value !== SOURCE;

export const isRtl = (locale: Locale) => locale === 'ar' || locale === 'fa' || locale === 'ur';

/** Name of each language in that language, for the language links. */
export const NATIVE_NAMES: Record<Locale, string> = {
  en: 'English', fr: 'Français', es: 'Español', pt: 'Português', de: 'Deutsch', 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文',
  ar: 'العربية', hi: 'हिन्दी', bn: 'বাংলা', id: 'Bahasa Indonesia', ja: '日本語', ru: 'Русский', it: 'Italiano', ko: '한국어',
  tr: 'Türkçe', vi: 'Tiếng Việt', ur: 'اردو', nl: 'Nederlands', pl: 'Polski', fa: 'فارسی', ta: 'தமிழ்', te: 'తెలుగు',
  mr: 'मराठी', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ',
};

/** Open Graph wants language_TERRITORY: the same territories as kmerhosting.com. */
const OG: Record<Locale, string> = {
  en: 'en_US', fr: 'fr_FR', es: 'es_ES', pt: 'pt_PT', de: 'de_DE', 'zh-Hans': 'zh_CN', 'zh-Hant': 'zh_TW', ar: 'ar_AR', hi: 'hi_IN',
  bn: 'bn_IN', id: 'id_ID', ja: 'ja_JP', ru: 'ru_RU', it: 'it_IT', ko: 'ko_KR', tr: 'tr_TR', vi: 'vi_VN', ur: 'ur_PK', nl: 'nl_NL',
  pl: 'pl_PL', fa: 'fa_IR', ta: 'ta_IN', te: 'te_IN', mr: 'mr_IN', gu: 'gu_IN', pa: 'pa_IN',
};
export const ogLocale = (locale: Locale) => OG[locale];

/** Languages written in latin letters: their articles may have a translated address. */
export const LATIN = new Set<Locale>(['en', 'fr', 'es', 'pt', 'de', 'id', 'it', 'tr', 'vi', 'nl', 'pl']);

/**
 * English name and flag of each language, as in the language menu of kmerhosting.com (flag-icons
 * square flags, by country code).
 */
export const LOCALE_INFO: Record<Locale, { label: string; flag: string }> = {
  en: { label: 'English', flag: 'gb' }, fr: { label: 'French', flag: 'fr' }, es: { label: 'Spanish', flag: 'es' },
  pt: { label: 'Portuguese', flag: 'pt' }, de: { label: 'German', flag: 'de' }, 'zh-Hans': { label: 'Chinese Simplified', flag: 'cn' },
  'zh-Hant': { label: 'Chinese Traditional', flag: 'tw' }, ar: { label: 'Arabic', flag: 'sa' }, hi: { label: 'Hindi', flag: 'in' },
  bn: { label: 'Bengali', flag: 'bd' }, id: { label: 'Indonesian', flag: 'id' }, ja: { label: 'Japanese', flag: 'jp' },
  ru: { label: 'Russian', flag: 'ru' }, it: { label: 'Italian', flag: 'it' }, ko: { label: 'Korean', flag: 'kr' },
  tr: { label: 'Turkish', flag: 'tr' }, vi: { label: 'Vietnamese', flag: 'vn' }, ur: { label: 'Urdu', flag: 'pk' },
  nl: { label: 'Dutch', flag: 'nl' }, pl: { label: 'Polish', flag: 'pl' }, fa: { label: 'Persian', flag: 'ir' },
  ta: { label: 'Tamil', flag: 'in' }, te: { label: 'Telugu', flag: 'in' }, mr: { label: 'Marathi', flag: 'in' },
  gu: { label: 'Gujarati', flag: 'in' }, pa: { label: 'Punjabi', flag: 'in' },
};

/** Cookie of the reader's language, shared with kmerhosting.com (same name, domain and lifetime rules). */
export const LOCALE_COOKIE = 'kh_locale';

/** The kh_locale cookie as kmerhosting.com writes it, shared by every kmerhosting.com site. */
export function localeCookie(locale: Locale) {
  const domain = typeof window !== 'undefined' && window.location.hostname.endsWith('kmerhosting.com') ? '; Domain=.kmerhosting.com' : '';
  return `${LOCALE_COOKIE}=${encodeURIComponent(locale)}; Path=/; Max-Age=31536000; SameSite=Lax; Secure${domain}`;
}
