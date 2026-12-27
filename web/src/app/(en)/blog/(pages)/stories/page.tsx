import SectionView, { sectionMetadata } from '@/views/section';

export const generateMetadata = () => sectionMetadata('Stories', 'en');

export default function StoriesPage() {
  return <SectionView section="Stories" locale="en" />;
}
