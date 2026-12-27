import SectionView, { sectionMetadata } from '@/views/section';

export const generateMetadata = () => sectionMetadata('News', 'en');

export default function NewsPage() {
  return <SectionView section="News" locale="en" />;
}
