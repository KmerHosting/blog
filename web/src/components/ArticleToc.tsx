'use client';

import { Accordion, AccordionItem } from '@carbon/react';
import type { ArticleHeading } from '@/components/ArticleBlocks';

/** Closed until the reader opens it, above the text. */
export default function ArticleTocCompact({ headings }: { headings: ArticleHeading[] }) {
  return (
    <nav className="kh-article-toc" aria-label="In this article">
      <Accordion>
        <AccordionItem title="In this article">
          <ol className="kh-article-toc__list">
            {headings.map((heading) => <li key={heading.id}><a href={`#${heading.id}`}>{heading.text}</a></li>)}
          </ol>
        </AccordionItem>
      </Accordion>
    </nav>
  );
}
