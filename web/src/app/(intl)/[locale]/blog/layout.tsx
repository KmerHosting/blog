import { isTargetLocale, SOURCE } from '@/lib/i18n';
import BlogShell, { shellMetadata } from '@/views/shell';

export { viewport } from '@/views/shell';

type Props = { params: Promise<{ locale: string }> };

// No language is built ahead: each page is made on its first visit, then kept and refreshed like the English ones.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return shellMetadata(isTargetLocale(locale) ? locale : SOURCE);
}

/** Translated pages: kmerhosting.com/<language>/blog. Each page answers 404 for a language that is not online. */
export default async function TranslatedLayout({ children, params }: Props & { children: React.ReactNode }) {
  const { locale } = await params;
  return <BlogShell locale={isTargetLocale(locale) ? locale : SOURCE}>{children}</BlogShell>;
}
