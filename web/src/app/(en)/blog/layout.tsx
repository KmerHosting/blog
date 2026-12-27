import BlogShell, { shellMetadata } from '@/views/shell';

export { viewport } from '@/views/shell';
export const metadata = shellMetadata('en');

/** English pages: kmerhosting.com/blog. */
export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <BlogShell locale="en">{children}</BlogShell>;
}
