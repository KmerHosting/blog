import type { Metadata } from 'next';
import Link from 'next/link';
import ArticleBody from '@/components/ArticleBody';
import Photo from '@/components/Photo';
import { shareMetadata } from '@/lib/share';
import { getAbout, getPageTexts } from '@/lib/strapi';
import '@/styles/article.css';

const TITLE = 'About this blog';

export async function generateMetadata(): Promise<Metadata> {
  const [about, texts] = await Promise.all([getAbout(), getPageTexts()]);
  const description = about?.intro || texts.homeIntro;
  return {
    title: 'About',
    description,
    alternates: { canonical: '/blog/about' },
    ...shareMetadata({ name: 'about', title: about?.title || 'About the KmerHosting Blog', description, path: '/about' }),
  };
}

export default async function AboutPage() {
  const [about, texts] = await Promise.all([getAbout(), getPageTexts()]);
  const sections = [
    { href: '/news', title: texts.newsTitle, text: texts.newsIntro },
    { href: '/guides', title: texts.guidesTitle, text: texts.guidesIntro },
    { href: '/stories', title: texts.storiesTitle, text: texts.storiesIntro },
  ];
  return (
    <article className="kh-article" aria-labelledby="about-title">
      <header className={about?.cover?.url ? 'np-hero' : 'np-hero np-hero--plain'}>
        <Photo image={about?.cover} sizes="100vw" priority />
        <div className="np-hero__text">
          <h1 id="about-title" className="np-hero__title">{about?.title || TITLE}</h1>
          <p className="np-hero__excerpt">{about?.intro || texts.homeIntro}</p>
        </div>
      </header>
      {about?.coverCredit ? <p className="np-credit">{about.coverCredit}</p> : null}
      <div className="np-read">
        {about?.content?.length ? <ArticleBody blocks={about.content} /> : null}
        <nav className="np-index" aria-label="Sections">
          {sections.map(({ href, title, text }) => (
            <Link prefetch={false} key={href} href={href}><strong>{title}</strong><span>{text}</span></Link>
          ))}
        </nav>
      </div>
    </article>
  );
}
