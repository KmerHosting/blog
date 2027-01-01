'use client';

import { Accordion, AccordionItem } from '@carbon/react';
import { useEffect, useState } from 'react';
import type { ArticleHeading } from '@/components/ArticleBlocks';
import { useI18n } from '@/components/I18n';
import { control } from '@/lib/tracking';

/** Phones and tablets: closed until the reader opens it, above the text. */
export default function ArticleTocCompact({ headings }: { headings: ArticleHeading[] }) {
  const { t } = useI18n();
  return (
    <nav className="kh-article-toc" aria-label={t.inThisArticle}>
      <Accordion>
        <AccordionItem title={t.inThisArticle} {...control('article.toc_toggle', 'top')}>
          <ol className="kh-article-toc__list">
            {headings.map((heading) => <li key={heading.id}><a href={`#${heading.id}`} {...control('article.toc', 'top')}>{heading.text}</a></li>)}
          </ol>
        </AccordionItem>
      </Accordion>
    </nav>
  );
}

/** Computers: always open beside the text. The part being read is marked. */
export function ArticleOutline({ headings }: { headings: ArticleHeading[] }) {
  const [current, setCurrent] = useState<string>();
  const { t } = useI18n();

  useEffect(() => {
    // The part being read is the last one whose title is above this line, 30% down the window.
    const above = new Set<string>();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) above.add(target.id);
        else above.delete(target.id);
      }
      setCurrent(headings.findLast(({ id }) => above.has(id))?.id);
    }, { rootMargin: '1000000px 0px -70% 0px' });
    for (const { id } of headings) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [headings]);

  return (
    <nav className="np-outline" aria-labelledby="outline-heading">
      <h2 id="outline-heading">{t.inThisArticle}</h2>
      <ol>
        {headings.map(({ id, text }) => (
          <li key={id}><a href={`#${id}`} aria-current={id === current ? 'location' : undefined} {...control('article.toc', 'sidebar')}>{text}</a></li>
        ))}
      </ol>
    </nav>
  );
}
