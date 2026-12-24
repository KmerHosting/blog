import SectionPage, { sectionMetadata } from '@/components/SectionPage';

export const generateMetadata = () => sectionMetadata('News');

export default function NewsPage() {
  return <SectionPage section="News" />;
}
