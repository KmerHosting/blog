'use client';

import { useI18n } from '@/components/I18n';

/** A wide table that scrolls on its own, named for screen readers in the page's language. */
export default function TableRegion({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return <div className="kh-article-body__table" role="region" aria-label={t.table} tabIndex={0}>{children}</div>;
}
