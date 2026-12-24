import SectionPage, { sectionMetadata } from '@/components/SectionPage';

export const generateMetadata = () => sectionMetadata('Guides');

export default function GuidesPage() {
  return <SectionPage section="Guides" />;
}
