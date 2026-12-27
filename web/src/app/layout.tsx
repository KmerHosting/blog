import type { Metadata, Viewport } from 'next';
import '@carbon/styles/css/styles.css';
import '@/styles/fonts.css';
import '@/styles/kmerhosting.css';
import './globals.css';
import { at, SITE } from '@/lib/site';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { CarbonExperienceProvider, CarbonRouteMotion } from '@/components/CarbonExperience';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark light',
  themeColor: '#161616',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://kmerhosting.com'),
  title: { default: 'KmerHosting Blog | Hosting and infrastructure guides', template: '%s | KmerHosting Blog' },
  description: 'Practical guides for faster, safer, more reliable websites, covering hosting, infrastructure, domains, email, databases, and DevOps.',
  openGraph: { type: 'website', siteName: 'KmerHosting Blog', title: 'KmerHosting Blog', description: 'Practical guides for faster, safer, more reliable websites.', url: SITE },
  twitter: { card: 'summary', title: 'KmerHosting Blog', description: 'Practical guides for faster, safer, more reliable websites.' },
  icons: {
    icon: [
      { url: at('/favicon_io/favicon.ico') },
      { url: at('/favicon_io/favicon-16x16.png'), sizes: '16x16', type: 'image/png' },
      { url: at('/favicon_io/favicon-32x32.png'), sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: at('/favicon_io/apple-touch-icon.png'), sizes: '180x180', type: 'image/png' }],
    other: [{ rel: 'manifest', url: at('/favicon_io/site.webmanifest') }],
  },
};

// Sets the saved theme before the first paint. Dark is the default, as on kmerhosting.com.
const themeScript = `try{var t=localStorage.getItem('kmerhosting-website-theme');if(t==='white'||t==='g10')document.documentElement.dataset.carbonTheme='white'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-carbon-theme="g100" data-density="compact" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Visit statistics, served by the main website at the root of kmerhosting.com (not under /blog). */}
        {process.env.NODE_ENV === 'production' && <script src="/visits.js" defer />}
      </head>
      <body>
        <CarbonExperienceProvider>
          <SiteHeader />
          <main id="main-content" className="page-main site-main">
            <CarbonRouteMotion>{children}</CarbonRouteMotion>
          </main>
          <SiteFooter />
        </CarbonExperienceProvider>
      </body>
    </html>
  );
}
