import ArticleView, { articleMetadata } from '@/views/article';
import { getArticles } from '@/lib/strapi';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const articles = await getArticles('en').catch(() => []);
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return articleMetadata('en', slug);
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  return <ArticleView locale="en" slug={slug} />;
}
