import type { ContentBlock } from '@/lib/strapi';

// Everything Strapi's block editor can produce. The API is JSON without a schema, so every
// field is optional and the renderer checks what it uses.
export type ArticleImage = {
  url?: string;
  alternativeText?: string | null;
  caption?: string | null;
  width?: number;
  height?: number;
};

export type ArticleNode = Omit<ContentBlock, 'children'> & {
  children?: ArticleNode[];
  format?: string;
  language?: string | null;
  url?: string;
  image?: ArticleImage | null;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
};

export type ArticleHeading = { id: string; text: string; level: 2 | 3 | 4 | 5 | 6 };

export function childrenOf(node: ArticleNode): ArticleNode[] {
  return Array.isArray(node.children) ? node.children.filter((child) => child && typeof child === 'object') : [];
}

export function plainText(node: ArticleNode): string {
  if (typeof node.text === 'string') return node.text;
  return childrenOf(node).map(plainText).join('');
}

function slugify(text: string) {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

/** One entry per heading, keyed by the position of its block. The page title is the only h1. */
export function articleHeadings(blocks: ArticleNode[]): Map<number, ArticleHeading> {
  const used = new Set<string>();
  const headings = new Map<number, ArticleHeading>();
  blocks.forEach((block, index) => {
    if (block?.type !== 'heading') return;
    const text = plainText(block).trim();
    if (!text) return;
    const base = slugify(text) || 'section';
    let id = base;
    for (let copy = 2; used.has(id); copy += 1) id = `${base}-${copy}`;
    used.add(id);
    const level = Math.min(6, Math.max(2, Math.trunc(Number(block.level)) || 2)) as ArticleHeading['level'];
    headings.set(index, { id, text, level });
  });
  return headings;
}

/** Only addresses a reader can open: no javascript: or data: links from the editor. */
export function safeUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const value = url.trim();
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (/^(\/(?!\/)|#|\?)/.test(value)) return value;
  return null;
}

/**
 * Strapi has no table block. A paragraph written as a Markdown table (cells split by "|", a line
 * of dashes under the first row) is shown as a real table. Returns rows of cells, or null.
 */
export function tableRows(block: ArticleNode): ArticleNode[][][] | null {
  if (!/^\s*\|.*\|\s*\n\s*\|[\s:|-]*-[\s:|-]*\|/.test(plainText(block))) return null;
  const rows: ArticleNode[][][] = [[[]]];
  for (const child of childrenOf(block)) {
    if (typeof child.text !== 'string') {
      rows.at(-1)!.at(-1)!.push(child);
      continue;
    }
    for (const part of child.text.split(/(\||\n)/)) {
      if (part === '\n') rows.push([[]]);
      else if (part === '|') rows.at(-1)!.push([]);
      else if (part) rows.at(-1)!.at(-1)!.push({ ...child, text: part });
    }
  }
  // The outer bars leave an empty cell on each side.
  const cells = rows.map((row) => row.slice(1, -1)).filter((row) => row.length > 0);
  const [head, , ...body] = cells;
  return [head, ...body.map((row) => head.map((_, column) => row[column] ?? []))];
}
