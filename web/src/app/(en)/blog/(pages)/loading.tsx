'use client';

import { usePathname } from 'next/navigation';
import { useI18n } from '@/components/I18n';
import PageSkeleton from '@/components/PageSkeleton';
import { pageOf } from '@/lib/site';

export default function LoadingPage() {
  const { t, plain } = useI18n();
  return <PageSkeleton path={pageOf(usePathname())} label={t.loading} plain={plain} />;
}
