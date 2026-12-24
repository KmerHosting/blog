import SectionPage, { sectionMetadata } from '@/components/SectionPage';

export const generateMetadata = () => sectionMetadata('Stories');

export default function StoriesPage() {
  return <SectionPage section="Stories" />;
}
