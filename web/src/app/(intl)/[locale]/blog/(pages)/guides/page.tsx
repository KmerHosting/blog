import { translatedLocale } from '@/lib/seo';
import SectionView, { sectionMetadata } from '@/views/section';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = await translatedLocale(params, '/guides');
  return sectionMetadata('Guides', locale);
}

export default async function GuidesPage({ params }: Props) {
  const locale = await translatedLocale(params, '/guides');
  return <SectionView section="Guides" locale={locale} />;
}
