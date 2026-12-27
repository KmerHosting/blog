import { translatedLocale } from '@/lib/seo';
import SectionView, { sectionMetadata } from '@/views/section';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = await translatedLocale(params, '/news');
  return sectionMetadata('News', locale);
}

export default async function NewsPage({ params }: Props) {
  const locale = await translatedLocale(params, '/news');
  return <SectionView section="News" locale={locale} />;
}
