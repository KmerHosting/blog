import HomeView, { homeMetadata } from '@/views/home';

export const generateMetadata = () => homeMetadata('en');

export default function Home() {
  return <HomeView locale="en" />;
}
