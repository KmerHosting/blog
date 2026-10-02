import type { Metadata, Viewport } from 'next';
import '@carbon/styles/css/styles.css';
import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { CarbonExperienceProvider, CarbonRouteMotion } from '@/components/CarbonExperience';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
  themeColor: '#161616',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://blog.kmerhosting.com'),
  title: { default: 'KmerHosting Blog | Hosting and infrastructure guides', template: '%s | KmerHosting Blog' },
  description: 'Practical guides for faster, safer, more reliable websites, covering hosting, infrastructure, domains, email, databases, and DevOps.',
  openGraph: { type: 'website', siteName: 'KmerHosting Blog', title: 'KmerHosting Blog', description: 'Practical guides for faster, safer, more reliable websites.', url: 'https://blog.kmerhosting.com' },
  twitter: { card: 'summary', title: 'KmerHosting Blog', description: 'Practical guides for faster, safer, more reliable websites.' },
  alternates: { canonical: 'https://blog.kmerhosting.com' },
  icons: {
    icon: [
      { url: '/favicon_io/favicon.ico' },
      { url: '/favicon_io/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon_io/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/favicon_io/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    other: [{ rel: 'manifest', url: '/favicon_io/site.webmanifest' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <CarbonExperienceProvider>
          <SiteHeader />
          <main id="main-content" className="site-main">
            <CarbonRouteMotion>{children}</CarbonRouteMotion>
          </main>
          <SiteFooter />
        </CarbonExperienceProvider>
      </body>
    </html>
  );
}
