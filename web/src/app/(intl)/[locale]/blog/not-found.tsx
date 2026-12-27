import ArticleStatus from '@/components/ArticleStatus';

export const metadata = { title: 'Not Found', robots: { index: false }, alternates: { canonical: null } };

export default function NotFound() {
  return <ArticleStatus kind="notFound" />;
}
