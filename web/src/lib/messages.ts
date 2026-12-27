import type { Locale } from '@/lib/i18n';
import ar from '@/messages/ar.json';
import bn from '@/messages/bn.json';
import de from '@/messages/de.json';
import en from '@/messages/en.json';
import es from '@/messages/es.json';
import fa from '@/messages/fa.json';
import fr from '@/messages/fr.json';
import gu from '@/messages/gu.json';
import hi from '@/messages/hi.json';
import id from '@/messages/id.json';
import it from '@/messages/it.json';
import ja from '@/messages/ja.json';
import ko from '@/messages/ko.json';
import mr from '@/messages/mr.json';
import nl from '@/messages/nl.json';
import pa from '@/messages/pa.json';
import pl from '@/messages/pl.json';
import pt from '@/messages/pt.json';
import ru from '@/messages/ru.json';
import ta from '@/messages/ta.json';
import te from '@/messages/te.json';
import tr from '@/messages/tr.json';
import ur from '@/messages/ur.json';
import vi from '@/messages/vi.json';
import zhHans from '@/messages/zh-Hans.json';
import zhHant from '@/messages/zh-Hant.json';

/** The interface words of the blog. Every language file has the keys of en.json. */
export type Messages = typeof en;

const ALL: Record<Locale, Messages> = {
  en, fr, es, pt, de, 'zh-Hans': zhHans, 'zh-Hant': zhHant, ar, hi, bn, id, ja, ru, it, ko, tr, vi, ur, nl, pl, fa, ta, te, mr, gu, pa,
};

export const messages = (locale: Locale): Messages => ALL[locale];

/** Fills {name} placeholders: format('By {author}', { author: 'Ana' }). */
export const format = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
