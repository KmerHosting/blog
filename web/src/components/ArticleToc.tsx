'use client';

import { Accordion, AccordionItem } from '@carbon/react';
import { useEffect, useState } from 'react';
import type { ArticleHeading } from '@/components/ArticleBlocks';

function TocLinks({ headings, current }: { headings: ArticleHeading[]; current?: string }) {
  return (
    <ol className="kh-article-toc__list">
      {headings.map((heading) => (
        <li key={heading.id} className={heading.level > 2 ? 'kh-article-toc__sub' : undefined}>
          <a href={`#${heading.id}`} aria-current={heading.id === current ? 'location' : undefined}>{heading.text}</a>
        </li>
      ))}
    </ol>
  );
}

/** Phones and tablets: closed until the reader opens it, above the text. */
export function ArticleTocCompact({ headings }: { headings: ArticleHeading[] }) {
  return (
    <nav className="kh-article-toc kh-article-toc--compact" aria-label="On this page">
      <Accordion>
        <AccordionItem title="On this page"><TocLinks headings={headings} /></AccordionItem>
      </Accordion>
    </nav>
  );
}

/** Desktop: stays beside the text and marks the section being read. */
export default function ArticleToc({ headings }: { headings: ArticleHeading[] }) {
  const [current, setCurrent] = useState<string>();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.25;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let active: string | undefined;
      for (const { id } of headings) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && (top <= line || (atEnd && top < window.innerHeight))) active = id;
      }
      setCurrent(active);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [headings]);

  return (
    <nav className="kh-article-toc" aria-labelledby="kh-article-toc-title">
      <h2 id="kh-article-toc-title" className="kh-article__aside-title">On this page</h2>
      <TocLinks headings={headings} current={current} />
    </nav>
  );
}
