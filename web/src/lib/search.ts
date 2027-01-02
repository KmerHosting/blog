/**
 * The search of the blog, in the reader's browser (components/BlogSearch.tsx loads this file when the
 * search opens). The index of one language comes from /blog/search-index/<language>; what the reader
 * types is compared with it here and never sent anywhere.
 */

/** One page of the blog. Short names, because the file is read by every reader who searches. */
export type SearchDoc = {
  /** Address, in its own language. */
  u: string;
  /** Title. */
  t: string;
  /** Summary. */
  x: string;
  /** Section: n(ews), g(uides), s(tories), or nothing for a page that is not an article. */
  s?: 'n' | 'g' | 's';
  /** Headings: anchor and text. */
  h: [string, string][];
  /** Text. */
  b: string;
};
/** v: shape of the file. version: changes with its content. Newest articles first. */
export type SearchIndex = { v: 1; locale: string; version: string; docs: SearchDoc[] };

/** A piece of text, highlighted or not. Shown as text: nothing is ever read as HTML. */
export type Piece = { text: string; hit: boolean };
export type Result = { doc: SearchDoc; url: string; title: Piece[]; heading: Piece[] | null; excerpt: Piece[] };
export type Found = { total: number; results: Result[] };

/* ---- Letters: one form for what readers write in several ways ---- */

const SPECIAL: Record<string, string> = {
  ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', đ: 'd', ð: 'd', ł: 'l', ı: 'i', þ: 'th', '’': "'", '‘': "'", '‐': '-', '‑': '-', '–': '-', '—': '-',
  ى: 'ي', ی: 'ي', ے: 'ي', ې: 'ي', ک: 'ك', ة: 'ه', ہ: 'ه', ھ: 'ه', ۃ: 'ه', ٱ: 'ا',
};
/** Accents, Arabic vowels and tatweel, the dot under Indic letters, and invisible characters. Indic vowel signs stay: they are letters. */
const MARKS = /[\u0300-\u036f\u064b-\u065f\u0670\u0640\u093c\u09bc\u0a3c\u0abc\u00ad\u200b-\u200f\u2060\ufe0f\ufeff]/g;
/** First digit of the other digits in use (Arabic, Persian, Indic). */
const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xbe6, 0xc66];
const known = new Map<string, string>();

function foldCharacter(character: string) {
  let folded = known.get(character);
  if (folded !== undefined) return folded;
  const code = character.codePointAt(0)!;
  const zero = ZEROS.find((start) => code >= start && code < start + 10);
  folded = zero !== undefined ? String(code - zero)
    : [...character.normalize('NFKD').toLowerCase().replace(MARKS, '')].map((letter) => SPECIAL[letter] ?? letter).join('').normalize('NFC');
  known.set(character, folded);
  return folded;
}

/** Text without case or accents. places receives, for each letter of the answer, its place in the text. */
export function fold(text: string, places?: number[]) {
  let result = '';
  let at = 0;
  for (const character of text) {
    const folded = foldCharacter(character);
    result += folded;
    if (places) for (let i = 0; i < folded.length; i += 1) places.push(at);
    at += character.length;
  }
  places?.push(at);
  return result;
}

const WORD = /[\p{L}\p{N}\p{M}]/u;
const MARK = /\p{M}/u;
const LOW_HALF = /[\udc00-\udfff]/;
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]/u;
/** A word in katakana (a foreign name), which the browser sometimes cuts in two. */
const KATAKANA = /^[\p{Script=Katakana}ー]{1,8}$/u;
const HIRAGANA = /^\p{Script=Hiragana}+$/u;
const LATIN_LETTER = /^[a-z]$/;

/* ---- Words of the question ---- */

/** forms: the word, then a simpler form that is worth a little less (plural, Arabic article). */
type Term = { forms: string[]; cjk: boolean; /** A short word followed by others (do, my): not the start of domain or MySQL. */ whole?: boolean };

/** Chinese and Japanese are written without spaces: the browser cuts them, or pairs of characters where it cannot. */
function segment(run: string, locale: string): string[] {
  const scripts = run.match(/[\p{Script=Katakana}ー]+|[^\p{Script=Katakana}ー]+/gu) ?? [run];
  if (scripts.length > 1) {
    const words = scripts.flatMap((part) => segment(part, locale));
    const useful = words.filter((word) => !(word.length <= 2 && HIRAGANA.test(word)));
    return useful.length ? useful : words;
  }
  if (run.length <= 2 || KATAKANA.test(run)) return [run];
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const words = [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(run)].map((part) => part.segment);
    // Japanese particles say nothing about the subject.
    const useful = words.filter((word) => !(word.length <= 2 && HIRAGANA.test(word)) && word !== '的');
    return useful.length ? useful : words;
  }
  return Array.from({ length: run.length - 1 }, (_, index) => run.slice(index, index + 2));
}

export function termsOf(query: string, locale: string): Term[] {
  const words: Term[] = [];
  for (const chunk of fold(query.normalize('NFC')).split(/\s+/)) {
    for (const [run] of chunk.matchAll(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]+|[^\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]+/gu)) {
      if (CJK.test(run)) {
        for (const word of segment(run, locale)) words.push({ forms: [word], cjk: true });
        continue;
      }
      // Kept whole: .com, node.js, 8.4, c++ and c#.
      for (const [word] of run.matchAll(/\.?[\p{L}\p{N}\p{M}]+(?:\.[\p{L}\p{N}\p{M}]+)*(?:\+\+|#)?/gu)) {
        const forms = [word];
        if (/^[a-z]{4,}s$/.test(word)) forms.push(word.slice(0, -1));
        if (/^ال.{3,}/.test(word)) forms.push(word.slice(2));
        words.push({ forms, cjk: false });
      }
    }
  }
  const seen = new Set<string>();
  const all = words.filter(({ forms: [word] }) => !seen.has(word) && seen.add(word));
  // A letter alone (l'hébergement) is only kept when there is nothing else.
  const longer = all.filter(({ forms: [word] }) => !LATIN_LETTER.test(word));
  const terms = (longer.length ? longer : all).slice(0, 12);
  return terms.map((term, index) => (index < terms.length - 1 && /^[a-z]{1,2}$/.test(term.forms[0]) ? { ...term, whole: true } : term));
}

/** Enough to search: two letters, or one Chinese, Japanese or Korean character. */
export const canSearch = (query: string) => {
  const folded = fold(query.normalize('NFC')).trim();
  return folded.length >= 2 ? WORD.test(folded) : CJK.test(folded) || /\p{Script=Hangul}/u.test(folded);
};

/* ---- Words in a text ---- */

/** Short words that Arabic joins to the next one: the, and, with, for. */
const ARABIC_PREFIX = /^(?:[وفبك]?ال|[وف]?لل?|[وفب])$/;

function startsWord(text: string, at: number, term: string) {
  if (at === 0 || !WORD.test(term[0]) || !WORD.test(text[at - 1]) || CJK.test(text[at - 1])) return true;
  if (!/[\u0600-\u06ff]/.test(term[0])) return false;
  let start = at;
  while (start > 0 && at - start < 4 && WORD.test(text[start - 1])) start -= 1;
  return ARABIC_PREFIX.test(text.slice(start, at));
}

type Hit = { at: number; end: number; quality: number };

/** Where a word is in a text: as a whole word, at the start of a longer one, or (inside) anywhere. */
function hitsOf(text: string, term: Term, inside: boolean, most = Infinity): Hit[] {
  const hits: Hit[] = [];
  term.forms.forEach((form, rank) => {
    if (rank && hits.length) return;
    for (let at = text.indexOf(form); at !== -1 && hits.length < most; at = text.indexOf(form, at + form.length)) {
      const end = at + form.length;
      const next = text[end] ?? '';
      let quality = 0;
      if (term.cjk) quality = 0.9;
      else if (startsWord(text, at, form)) {
        const whole = !WORD.test(next) || CJK.test(next);
        if (whole) quality = LATIN_LETTER.test(form) && /[+#]/.test(next) ? 0 : 1;
        // 8.3 is not 8.35, and a letter alone is not the start of everything.
        else quality = term.whole || LATIN_LETTER.test(form) || (form.includes('.') && /\d/.test(next)) ? 0 : 0.75;
      } else if (inside && form.length > 2 && !term.whole) quality = 0.3;
      if (quality) hits.push({ at, end, quality: rank ? quality * 0.8 : quality });
    }
  });
  return hits;
}

/* ---- Ranking ---- */

type Prepared = { doc: SearchDoc; title: string; headings: string[]; allHeadings: string; excerpt: string; body: string; /** Of each letter of body in the text, once it has been shown. */ places?: number[] };
export type Engine = { index: SearchIndex; docs: Prepared[] };

export function prepare(index: SearchIndex): Engine {
  return {
    index,
    docs: index.docs.map((doc) => {
      const headings = doc.h.map(([, text]) => fold(text));
      return { doc, title: fold(doc.t), headings, allHeadings: headings.join('\n'), excerpt: fold(doc.x), body: fold(doc.b) };
    }),
  };
}

/** Title, headings, summary, text. */
const WEIGHTS = [100, 30, 12, 3];
const SHOWN = 20;
const squeeze = (text: string, compact: boolean) => text.trim().replace(/\s+/g, compact ? '' : ' ');

type Scored = { item: Prepared; order: number; best: number[]; found: boolean[]; inTitle: boolean[] };

/**
 * The exact words of the title first, then words of the title, headings, summary and text. Every word of the
 * question must be in the page. Only when no page has them all: inside longer words, then two words out of three.
 */
export function search({ index, docs }: Engine, query: string): Found {
  const terms = termsOf(query, index.locale);
  if (!terms.length || !canSearch(query)) return { total: 0, results: [] };
  const compact = terms.some((term) => term.cjk);
  const phrase = squeeze(fold(query.normalize('NFC')), compact);
  const asPhrase: Term = { forms: [phrase], cjk: compact };

  const look = (inside: boolean): Scored[] => docs.map((item, order) => {
    const best: number[] = [];
    const inTitle: boolean[] = [];
    for (const term of terms) {
      const scores = [item.title, item.allHeadings, item.excerpt, item.body].map((text, field) => {
        const hits = hitsOf(text, term, inside, 6);
        if (!hits.length) return 0;
        return WEIGHTS[field] * Math.max(...hits.map((hit) => hit.quality)) + (field === 3 ? hits.length * 0.5 : 0);
      });
      const top = Math.max(...scores);
      inTitle.push(scores[0] > 0);
      best.push(top + (scores.reduce((sum, score) => sum + score, 0) - top) * 0.25);
    }
    return { item, order, best, found: best.map((score) => score > 0), inTitle };
  });

  const complete = (scored: Scored[]) => scored.filter(({ found }) => found.every(Boolean));
  let inside = false;
  let scored = look(false);
  let kept = complete(scored);
  if (!kept.length) {
    const wider = look(true);
    kept = complete(wider);
    if (kept.length) {
      inside = true;
      scored = wider;
    } else if (terms.length >= 3) kept = scored.filter(({ found }) => found.filter(Boolean).length >= Math.ceil((terms.length * 2) / 3));
  }

  // A word that is everywhere says less than a rare one.
  const rarity = terms.map((_, position) => {
    const having = scored.filter(({ found }) => found[position]).length;
    return Math.max(0.25, Math.log(1 + docs.length / Math.max(1, having)) / Math.log(1 + docs.length));
  });
  const total = (entry: Scored) => {
    const { item } = entry;
    let score = entry.best.reduce((sum, value, position) => sum + value * rarity[position], 0);
    const title = squeeze(item.title, compact);
    if (title === phrase) score += 2000;
    else if (hitsOf(title, asPhrase, false, 1).length) score += 1000;
    else if (entry.inTitle.every(Boolean)) score += 500;
    // Of two titles that have the words, the one that says little else.
    if (entry.inTitle.every(Boolean)) score += (60 * terms.reduce((sum, term) => sum + term.forms[0].length, 0)) / title.length;
    if (terms.length > 1) {
      if (item.headings.some((heading) => hitsOf(squeeze(heading, compact), asPhrase, false, 1).length)) score += 120;
      else if (headingOf(item, terms, inside) !== -1) score += 60;
      if (hitsOf(squeeze(item.excerpt, compact), asPhrase, false, 1).length) score += 40;
      if (hitsOf(item.body, asPhrase, false, 1).length) score += 20;
    }
    return score;
  };
  const ranked = kept.map((entry) => ({ entry, score: total(entry) })).sort((a, b) => b.score - a.score || a.entry.order - b.entry.order);

  return {
    total: ranked.length,
    results: ranked.slice(0, SHOWN).map(({ entry: { item, inTitle } }) => {
      // Not in the title but all in one heading: the result opens that part of the article.
      const part = inTitle.every(Boolean) ? -1 : headingOf(item, terms, inside);
      const [anchor, heading] = item.doc.h[part] ?? [];
      return {
        doc: item.doc,
        url: anchor ? `${item.doc.u}#${encodeURIComponent(anchor)}` : item.doc.u,
        title: highlight(item.doc.t, terms, inside),
        heading: heading ? highlight(heading, terms, inside) : null,
        excerpt: excerptOf(item, terms, inside),
      };
    }),
  };
}

const headingOf = (item: Prepared, terms: Term[], inside: boolean) => item.headings.findIndex((heading) => terms.every((term) => hitsOf(heading, term, inside, 1).length));

/* ---- What a result shows ---- */

/** The places of the words in a text, in order and without overlaps, as places of the original text. */
function spansOf(text: string, terms: Term[], inside: boolean, ready?: { folded: string; places: number[] }) {
  const places = ready?.places ?? [];
  const folded = ready?.folded ?? fold(text, places);
  const spans = terms.flatMap((term, position) => hitsOf(folded, term, inside, 60).map(({ at, end }) => ({ start: places[at], end: places[end], position })));
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  let last = 0;
  return spans.filter((span) => {
    if (span.start < last) return false;
    // A letter and its vowel sign are drawn together.
    while (span.end < text.length && MARK.test(text[span.end])) span.end += 1;
    last = span.end;
    return true;
  });
}

type Span = ReturnType<typeof spansOf>[number];

function cut(text: string, spans: Span[], from: number, to: number): Piece[] {
  const pieces: Piece[] = [];
  let at = from;
  const add = (end: number, hit: boolean) => {
    if (end > at) pieces.push({ text: text.slice(at, end), hit });
    at = Math.max(at, end);
  };
  for (const span of spans) {
    if (span.start < from || span.end > to) continue;
    // Two words that touch (数据 and 库) are one highlight.
    const before = pieces[pieces.length - 1];
    if (before?.hit && span.start === at) {
      before.text += text.slice(at, span.end);
      at = span.end;
      continue;
    }
    add(span.start, false);
    add(span.end, true);
  }
  add(to, false);
  return pieces;
}

export const highlight = (text: string, terms: Term[], inside = false) => cut(text, spansOf(text, terms, inside), 0, text.length);

/** The summary when it has the words, otherwise the part of the text that has most of them. */
function excerptOf(item: Prepared, terms: Term[], inside: boolean): Piece[] {
  const { doc } = item;
  const summary = spansOf(doc.x, terms, inside);
  let most = new Set(summary.map((span) => span.position)).size;
  let spans: Span[] = [];
  if (most < terms.length) {
    if (!item.places) fold(doc.b, item.places = []);
    spans = spansOf(doc.b, terms, inside, { folded: item.body, places: item.places });
  }
  const size = CJK.test(doc.t) ? 90 : 170;
  let start = -1;
  for (let first = 0; first < spans.length && most < terms.length; first += 1) {
    const inWindow = new Set<number>();
    for (let next = first; next < spans.length && spans[next].end - spans[first].start < size * 0.7; next += 1) inWindow.add(spans[next].position);
    if (inWindow.size > most) {
      most = inWindow.size;
      start = spans[first].start;
    }
  }
  if (start === -1) return cut(doc.x, summary, 0, doc.x.length);

  // Start and stop between two words, or between two characters where words are not separated.
  const text = doc.b;
  let from = Math.max(0, start - Math.round(size * 0.3));
  const space = from ? text.slice(from, start).search(/\s/) : -1;
  if (space !== -1) from += space + 1;
  while (from < start && (MARK.test(text[from]) || LOW_HALF.test(text[from]))) from += 1;
  let to = Math.min(text.length, from + size);
  if (to < text.length) {
    const back = text.slice(from, to).search(/\s\S*$/);
    if (back > size * 0.75) to = from + back;
    while (to < text.length && (MARK.test(text[to]) || LOW_HALF.test(text[to]))) to += 1;
  }
  return [...(from ? [{ text: '… ', hit: false }] : []), ...cut(text, spans, from, to), ...(to < text.length ? [{ text: ' …', hit: false }] : [])];
}
