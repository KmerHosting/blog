import { translatedArticle } from '@/lib/seo';
import ArticleView, { articleMetadata } from '@/views/article';

type Props = { params: Promise<{ locale: string; slug: string }> };

// Made on the first visit, then kept and refreshed.
export function generateStaticParams() {
  return [];
}

// An article page exists only when its translation is published (so its language is online).
export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await translatedArticle(params);
  return articleMetadata(locale, slug);
}

export default async function ArticlePage({ params }: Props) {
  const { locale, slug } = await translatedArticle(params);
  return <ArticleView locale={locale} slug={slug} />;
}
