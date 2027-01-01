import type { Metadata } from 'next';
import Link from 'next/link';
import ArticleBody from '@/components/ArticleBody';
import ListData from '@/components/ListData';
import Photo from '@/components/Photo';
import type { Locale } from '@/lib/i18n';
import { messages } from '@/lib/messages';
import { pageAlternates } from '@/lib/seo';
import { shareMetadata } from '@/lib/share';
import { blogPath } from '@/lib/site';
import { getAbout, getPageTexts } from '@/lib/strapi';
import { control } from '@/lib/tracking';
import '@/styles/article.css';

export async function aboutMetadata(locale: Locale): Promise<Metadata> {
  const [about, texts] = await Promise.all([getAbout(locale), getPageTexts(locale)]);
  const t = messages(locale);
  const description = about?.intro || texts.homeIntro;
  return {
    title: t.about,
    description,
    alternates: await pageAlternates(locale, '/about'),
    ...shareMetadata({ name: 'about', title: about?.title || t.aboutSeoTitle, description, path: '/about', locale }),
  };
}

/** The About page. A language whose About page is not written (or not reviewed) shows the built-in title and the sections. */
export default async function AboutView({ locale }: { locale: Locale }) {
  const [about, texts] = await Promise.all([getAbout(locale), getPageTexts(locale)]);
  const t = messages(locale);
  const sections = [
    { href: '/news', title: texts.newsTitle, text: texts.newsIntro },
    { href: '/guides', title: texts.guidesTitle, text: texts.guidesIntro },
    { href: '/stories', title: texts.storiesTitle, text: texts.storiesIntro },
  ];
  return (
    <article className="kh-article" aria-labelledby="about-title">
      <ListData type="AboutPage" locale={locale} path="/about" name={about?.title || t.aboutTitle} description={about?.intro || t.aboutTitle} />
      <header className={about?.cover?.url ? 'np-hero' : 'np-hero np-hero--plain'}>
        <Photo image={about?.cover} sizes="100vw" priority />
        <div className="np-hero__text">
          <h1 id="about-title" className="np-hero__title">{about?.title || t.aboutTitle}</h1>
          <p className="np-hero__excerpt">{about?.intro || texts.homeIntro}</p>
        </div>
      </header>
      {about?.coverCredit ? <p className="np-credit">{about.coverCredit}</p> : null}
      <div className="np-read">
        {about?.content?.length ? <ArticleBody blocks={about.content} locale={locale} /> : null}
        <nav className="np-index" aria-label={t.sections}>
          {sections.map(({ href, title, text }) => (
            <Link prefetch={false} key={href} href={blogPath(locale, href)} {...control('site.section', 'list')}><strong>{title}</strong><span>{text}</span></Link>
          ))}
        </nav>
      </div>
    </article>
  );
}
