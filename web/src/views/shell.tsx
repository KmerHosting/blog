import type { Metadata, Viewport } from 'next';
import '@carbon/styles/css/styles.css';
import 'flag-icons/css/flag-icons.min.css';
import '@/styles/fonts.css';
import '@/styles/kmerhosting.css';
import '@/styles/globals.css';
import { CarbonExperienceProvider, CarbonRouteMotion } from '@/components/CarbonExperience';
import { I18nProvider } from '@/components/I18n';
import SiteFooter from '@/components/SiteFooter';
import LanguageSuggestion from '@/components/LanguageSuggestion';
import SiteHeader from '@/components/SiteHeader';
import { isRtl, type Locale } from '@/lib/i18n';
import { messages } from '@/lib/messages';
import { at, blogUrl } from '@/lib/site';
import { getLiveLocales } from '@/lib/strapi';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark light',
  themeColor: '#161616',
};

export function shellMetadata(locale: Locale): Metadata {
  const t = messages(locale);
  return {
    metadataBase: new URL('https://kmerhosting.com'),
    title: { default: `KmerHosting Blog | ${t.siteTitle}`, template: '%s | KmerHosting Blog' },
    description: t.siteDescription,
    openGraph: { type: 'website', siteName: 'KmerHosting Blog', title: 'KmerHosting Blog', description: t.shortDescription, url: blogUrl(locale) },
    twitter: { card: 'summary', title: 'KmerHosting Blog', description: t.shortDescription },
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
}

// Sets the saved theme before the first paint. Dark is the default, as on kmerhosting.com.
const themeScript = `try{var t=localStorage.getItem('kmerhosting-website-theme');if(t==='white'||t==='g10')document.documentElement.dataset.carbonTheme='white'}catch(e){}`;

/** The page around every view, in one language: <html lang dir>, header, footer. */
export default async function BlogShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  // Languages in which the blog is online: the language menu and the language card offer only these.
  const live = await getLiveLocales();
  return (
    <html lang={locale} dir={isRtl(locale) ? 'rtl' : 'ltr'} data-carbon-theme="g100" data-density="compact" data-scroll-behavior="smooth" suppressHydrationWarning>
      {/* eslint-disable-next-line @next/next/no-head-element -- this is the root layout's <head>, shared by both language layouts */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Visit statistics, served by the main website at the root of kmerhosting.com (not under /blog). */}
        {process.env.NODE_ENV === 'production' && <script src="/visits.js" defer />}
      </head>
      <body>
        <I18nProvider locale={locale} t={messages(locale)}>
          <CarbonExperienceProvider>
            <SiteHeader languages={live} />
            <main id="main-content" className="page-main site-main">
              <CarbonRouteMotion>{children}</CarbonRouteMotion>
            </main>
            <SiteFooter locale={locale} />
            <LanguageSuggestion languages={live} />
          </CarbonExperienceProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
