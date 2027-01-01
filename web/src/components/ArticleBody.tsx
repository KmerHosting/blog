import type { ReactNode } from 'react';
import { Button, Link, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@carbon/react';
import {
  articleHeadings,
  childrenOf,
  plainText,
  safeUrl,
  tableRows,
  type ArticleImage,
  type ArticleNode,
} from '@/components/ArticleBlocks';
import ArticleCode from '@/components/ArticleCode';
import TableRegion from '@/components/TableRegion';
import Photo from '@/components/Photo';
import { SOURCE, type Locale } from '@/lib/i18n';
import { actionOf, localizeUrl } from '@/lib/links';
import { mediaUrl } from '@/lib/media';
import { getIndex, type ContentBlock } from '@/lib/strapi';
import { cta, linkControl } from '@/lib/tracking';

/** Turns the address kept by the CMS into the one of the reader's language. */
type Resolve = (url: string) => string;

function Inline({ nodes, resolve }: { nodes: ArticleNode[]; resolve: Resolve }): ReactNode {
  return nodes.map((node, index) => {
    if (typeof node.text === 'string') {
      let content: ReactNode = node.text;
      if (node.code) content = <code>{content}</code>;
      if (node.bold) content = <strong>{content}</strong>;
      if (node.italic) content = <em>{content}</em>;
      if (node.underline) content = <u>{content}</u>;
      if (node.strikethrough) content = <s>{content}</s>;
      return <span key={index}>{content}</span>;
    }
    const children = <Inline nodes={childrenOf(node)} resolve={resolve} />;
    const href = node.type === 'link' ? safeUrl(node.url) : null;
    const action = href ? actionOf(href) : null;
    return href ? <Link key={index} href={resolve(href)} inline {...(action ? cta(action, href, 'inline') : linkControl(href))}>{children}</Link> : <span key={index}>{children}</span>;
  });
}

/** The only link of a paragraph without any other text, when it leads to an order form or to the migration request. */
function actionLink(block: ArticleNode) {
  const [link, ...others] = childrenOf(block).filter((child) => child.type === 'link' || plainText(child).trim());
  const href = link?.type === 'link' && !others.length && plainText(link).trim() ? safeUrl(link.url) : null;
  const action = href ? actionOf(href) : null;
  return href && action ? { href, action, label: plainText(link).trim() } : null;
}

function List({ node, resolve }: { node: ArticleNode; resolve: Resolve }) {
  // The editor puts a nested list next to the item it belongs to: move it inside that item.
  const items: { content: ArticleNode[]; lists: ArticleNode[] }[] = [];
  for (const child of childrenOf(node)) {
    if (child.type !== 'list') items.push({ content: child.type === 'list-item' ? childrenOf(child) : [child], lists: [] });
    else if (items.length) items[items.length - 1].lists.push(child);
    else items.push({ content: [], lists: [child] });
  }
  if (!items.length) return null;
  const Tag = node.format === 'ordered' ? 'ol' : 'ul';
  return (
    <Tag>
      {items.map((item, index) => (
        <li key={index}>
          <Inline nodes={item.content} resolve={resolve} />
          {item.lists.map((list, position) => <List key={position} node={list} resolve={resolve} />)}
        </li>
      ))}
    </Tag>
  );
}

function Picture({ image }: { image: ArticleImage }) {
  if (!mediaUrl(image.url)) return null;
  return (
    <figure className="kh-article-body__figure">
      <Photo image={image} sizes="(min-width: 84rem) 56rem, (min-width: 66rem) calc(100vw - 26rem), 100vw" />
      {image.caption ? <figcaption>{image.caption}</figcaption> : null}
    </figure>
  );
}

function DataTable({ rows, resolve }: { rows: ArticleNode[][][]; resolve: Resolve }) {
  const [head, ...body] = rows;
  return (
    <TableRegion>
      <Table size="lg" useZebraStyles={false}>
        <TableHead>
          <TableRow>{head.map((cell, index) => <TableHeader key={index}><Inline nodes={cell} resolve={resolve} /></TableHeader>)}</TableRow>
        </TableHead>
        <TableBody>
          {body.map((row, index) => (
            <TableRow key={index}>{row.map((cell, column) => <TableCell key={column}><Inline nodes={cell} resolve={resolve} /></TableCell>)}</TableRow>
          ))}
        </TableBody>
      </Table>
    </TableRegion>
  );
}

function Blocks({ blocks, resolve }: { blocks: ArticleNode[]; resolve: Resolve }): ReactNode {
  const headings = articleHeadings(blocks);
  const lastAction = blocks.findLastIndex((block) => block?.type === 'paragraph' && actionLink(block));
  return blocks.map((block, index) => {
    if (!block || typeof block !== 'object') return null;
    const children = childrenOf(block);

    if (block.type === 'heading') {
      const heading = headings.get(index);
      if (!heading) return null;
      const Tag = `h${heading.level}` as const;
      return <Tag key={index} id={heading.id}><Inline nodes={children} resolve={resolve} /></Tag>;
    }
    if (block.type === 'list') return <List key={index} node={block} resolve={resolve} />;
    if (block.type === 'image') return block.image ? <Picture key={index} image={block.image} /> : null;
    if (block.type === 'code') {
      const code = plainText(block).replace(/\n+$/, '');
      return code ? <ArticleCode key={index} code={code} language={block.language} /> : null;
    }
    if (block.type === 'quote') {
      return plainText(block).trim() ? <blockquote key={index}><p><Inline nodes={children} resolve={resolve} /></p></blockquote> : null;
    }

    // A block this page does not know: show the blocks or the text it holds.
    if (block.type !== 'paragraph' && children.some((child) => child.type && !['text', 'link'].includes(child.type))) {
      return <Blocks key={index} blocks={children} resolve={resolve} />;
    }
    if (!plainText(block).trim()) return null;
    const rows = tableRows(block);
    if (rows) return <DataTable key={index} rows={rows} resolve={resolve} />;
    const action = actionLink(block);
    if (action) {
      const placement = index < blocks.length / 4 ? 'top' : index === lastAction ? 'end' : 'middle';
      return <p key={index} className="kh-article-body__action"><Button href={resolve(action.href)} {...cta(action.action, action.href, placement)}>{action.label}</Button></p>;
    }
    return <p key={index}><Inline nodes={children.length ? children : [{ type: 'text', text: block.text }]} resolve={resolve} /></p>;
  });
}

export default async function ArticleBody({ blocks, locale }: { blocks: ContentBlock[]; locale: Locale }) {
  const index = locale === SOURCE ? [] : await getIndex().catch(() => []);
  return (
    <div className="kh-article-body" data-kh-read data-kh-zone="article.body">
      <Blocks blocks={Array.isArray(blocks) ? blocks : []} resolve={(url) => localizeUrl(url, locale, index)} />
    </div>
  );
}
