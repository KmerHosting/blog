import { translatedLocale } from '@/lib/seo';
import HomeView, { homeMetadata } from '@/views/home';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = await translatedLocale(params, '/');
  return homeMetadata(locale);
}

export default async function Home({ params }: Props) {
  const locale = await translatedLocale(params, '/');
  return <HomeView locale={locale} />;
}
