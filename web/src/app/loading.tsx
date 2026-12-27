'use client';

import { usePathname } from 'next/navigation';
import PageSkeleton from '@/components/PageSkeleton';

export default function LoadingPage() {
  return <PageSkeleton path={usePathname()} />;
}
