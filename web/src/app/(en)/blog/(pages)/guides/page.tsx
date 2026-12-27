import SectionView, { sectionMetadata } from '@/views/section';

export const generateMetadata = () => sectionMetadata('Guides', 'en');

export default function GuidesPage() {
  return <SectionView section="Guides" locale="en" />;
}
