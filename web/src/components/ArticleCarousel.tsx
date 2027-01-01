import Link from 'next/link';
import { ChevronRight } from '@carbon/icons-react';
import ArticleCard from '@/components/ArticleCard';
import CarouselTrack from '@/components/CarouselTrack';
import type { Locale } from '@/lib/i18n';
import { format, messages } from '@/lib/messages';
import type { ListedArticle } from '@/lib/strapi';
import { control } from '@/lib/tracking';

export type CarouselShape = 'wide' | 'card' | 'large';

/** Wait before the next article, in ms. Not the same for each shape, so that two blocks never move together. */
const WAIT: Record<CarouselShape, number> = { card: 5000, wide: 5500, large: 6000 };

type ArticleCarouselProps = {
  /** Id of the title, which names the section. */
  id: string;
  title: string;
  /** Full address of the page with all the articles. */
  href: string;
  articles: ListedArticle[];
  locale: Locale;
  /** On a computer: one article per view (wide), three (card), or two and the start of the next (large). */
  shape?: CarouselShape;
  delay?: number;
};

/** A section of the home page: its title, the link to all its articles, and the articles in a row that slides. */
export default function ArticleCarousel({ id, title, href, articles, locale, shape = 'card', delay = WAIT[shape] }: ArticleCarouselProps) {
  if (!articles.length) return null;
  const t = messages(locale);
  const heading = <h2 id={id}>{title}</h2>;
  const all = <Link prefetch={false} href={href} aria-label={format(t.seeAllOf, { title })} {...control('article.all', 'top')}>{t.seeAll}<ChevronRight size={16} aria-hidden="true" /></Link>;

  // A single article fills the line and stays still.
  if (articles.length === 1) {
    return (
      <section className="np-strip" aria-labelledby={id} data-kh-zone="home.section">
        <div className="np-strip__head">{heading}{all}</div>
        <ul className="np-grid np-grid--few"><li><ArticleCard article={articles[0]} locale={locale} shape="wide" /></li></ul>
      </section>
    );
  }
  return (
    <CarouselTrack labelledBy={id} heading={heading} all={all} className={`np-car np-car--${shape}${articles.length === 2 ? ' np-car--two' : ''}`} delay={delay}>
      {articles.map((article) => <li key={`${article.locale ?? ''}-${article.slug}`}><ArticleCard article={article} locale={locale} shape={shape === 'wide' ? 'wide' : 'card'} /></li>)}
    </CarouselTrack>
  );
}
