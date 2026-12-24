import type { Metadata } from 'next';
import ArticleStatus from '@/components/ArticleStatus';

export const metadata: Metadata = { title: 'Not Found', alternates: { canonical: null } };

export default function NotFound() {
  return <ArticleStatus kind="notFound" />;
}
