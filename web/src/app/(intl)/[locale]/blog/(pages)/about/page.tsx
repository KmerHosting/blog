import { translatedLocale } from '@/lib/seo';
import AboutView, { aboutMetadata } from '@/views/about';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = await translatedLocale(params, '/about');
  return aboutMetadata(locale);
}

export default async function AboutPage({ params }: Props) {
  const locale = await translatedLocale(params, '/about');
  return <AboutView locale={locale} />;
}
