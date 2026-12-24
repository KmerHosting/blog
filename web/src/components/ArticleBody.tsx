import type { ReactNode } from 'react';
import { Link, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@carbon/react';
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
import type { ContentBlock } from '@/lib/strapi';

function Inline({ nodes }: { nodes: ArticleNode[] }): ReactNode {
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
    const children = <Inline nodes={childrenOf(node)} />;
    const href = node.type === 'link' ? safeUrl(node.url) : null;
    return href ? <Link key={index} href={href} inline>{children}</Link> : <span key={index}>{children}</span>;
  });
}

function List({ node }: { node: ArticleNode }) {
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
          <Inline nodes={item.content} />
          {item.lists.map((list, position) => <List key={position} node={list} />)}
        </li>
      ))}
    </Tag>
  );
}

function Picture({ image }: { image: ArticleImage }) {
  const src = safeUrl(image.url);
  if (!src) return null;
  return (
    <figure className="kh-article-body__figure">
      {/* The file comes from the CMS at its own size: next/image would need every media host listed. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={image.alternativeText ?? ''}
        width={image.width || undefined}
        height={image.height || undefined}
        loading="lazy"
        decoding="async"
      />
      {image.caption ? <figcaption>{image.caption}</figcaption> : null}
    </figure>
  );
}

function DataTable({ rows }: { rows: ArticleNode[][][] }) {
  const [head, ...body] = rows;
  return (
    <div className="kh-article-body__table" role="region" aria-label="Table" tabIndex={0}>
      <Table size="lg" useZebraStyles={false}>
        <TableHead>
          <TableRow>{head.map((cell, index) => <TableHeader key={index}><Inline nodes={cell} /></TableHeader>)}</TableRow>
        </TableHead>
        <TableBody>
          {body.map((row, index) => (
            <TableRow key={index}>{row.map((cell, column) => <TableCell key={column}><Inline nodes={cell} /></TableCell>)}</TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Blocks({ blocks }: { blocks: ArticleNode[] }): ReactNode {
  const headings = articleHeadings(blocks);
  return blocks.map((block, index) => {
    if (!block || typeof block !== 'object') return null;
    const children = childrenOf(block);

    if (block.type === 'heading') {
      const heading = headings.get(index);
      if (!heading) return null;
      const Tag = `h${heading.level}` as const;
      return <Tag key={index} id={heading.id}><Inline nodes={children} /></Tag>;
    }
    if (block.type === 'list') return <List key={index} node={block} />;
    if (block.type === 'image') return block.image ? <Picture key={index} image={block.image} /> : null;
    if (block.type === 'code') {
      const code = plainText(block).replace(/\n+$/, '');
      return code ? <ArticleCode key={index} code={code} language={block.language} /> : null;
    }
    if (block.type === 'quote') {
      return plainText(block).trim() ? <blockquote key={index}><p><Inline nodes={children} /></p></blockquote> : null;
    }

    // A block this page does not know: show the blocks or the text it holds.
    if (block.type !== 'paragraph' && children.some((child) => child.type && !['text', 'link'].includes(child.type))) {
      return <Blocks key={index} blocks={children} />;
    }
    if (!plainText(block).trim()) return null;
    const rows = tableRows(block);
    if (rows) return <DataTable key={index} rows={rows} />;
    return <p key={index}><Inline nodes={children.length ? children : [{ type: 'text', text: block.text }]} /></p>;
  });
}

export default function ArticleBody({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="kh-article-body">
      <Blocks blocks={Array.isArray(blocks) ? blocks : []} />
    </div>
  );
}
