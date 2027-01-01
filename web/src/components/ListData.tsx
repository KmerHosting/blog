import { articlePath } from '@/components/ArticleCard';
import type { Locale } from '@/lib/i18n';
import { blogUrl, ORIGIN } from '@/lib/site';
import type { ListedArticle } from '@/lib/strapi';

/** Structured data of a page that lists articles (home, News, Guides, Stories) or presents the blog. */
export default function ListData({ type = 'CollectionPage', locale, path, name, description, articles = [] }: {
  type?: 'CollectionPage' | 'AboutPage';
  locale: Locale;
  path: string;
  name: string;
  description: string;
  articles?: ListedArticle[];
}) {
  const data = {
    '@context': 'https://schema.org',
    '@type': type,
    name,
    description,
    url: blogUrl(locale, path),
    inLanguage: locale,
    publisher: { '@type': 'Organization', '@id': `${ORIGIN}/#organization`, name: 'KmerHosting', url: `${ORIGIN}/` },
    ...(articles.length
      ? { mainEntity: { '@type': 'ItemList', itemListElement: articles.map((article, index) => ({ '@type': 'ListItem', position: index + 1, name: article.title, url: `${ORIGIN}${articlePath(article)}` })) } }
      : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
