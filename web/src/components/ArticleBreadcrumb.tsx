import { at } from '@/lib/site';
import { Breadcrumb, BreadcrumbItem } from '@carbon/react';

/** Muted links separated by chevrons, as on kmerhosting.com. The last item is the current page. */
export default function ArticleBreadcrumb({ items, current }: { items: { label: string; href: string }[]; current: string }) {
  return (
    <Breadcrumb noTrailingSlash className="kh-article-breadcrumb">
      {items.map((item) => <BreadcrumbItem key={item.href} href={at(item.href)}>{item.label}</BreadcrumbItem>)}
      <BreadcrumbItem isCurrentPage>{current}</BreadcrumbItem>
    </Breadcrumb>
  );
}
