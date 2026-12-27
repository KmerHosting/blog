'use client';

import { useEffect } from 'react';
import ArticleStatus from '@/components/ArticleStatus';

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { console.error(error); }, [error]);

  return <ArticleStatus kind="error" />;
}
