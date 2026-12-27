import AboutView, { aboutMetadata } from '@/views/about';

export const generateMetadata = () => aboutMetadata('en');

export default function AboutPage() {
  return <AboutView locale="en" />;
}
