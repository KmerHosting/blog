import { translatedLocale } from '@/lib/seo';
import SectionView, { sectionMetadata } from '@/views/section';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = await translatedLocale(params, '/stories');
  return sectionMetadata('Stories', locale);
}

export default async function StoriesPage({ params }: Props) {
  const locale = await translatedLocale(params, '/stories');
  return <SectionView section="Stories" locale={locale} />;
}
