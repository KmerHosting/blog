import type { NextConfig } from 'next';

// Pictures of the CMS, served under kmerhosting.com/blog/media.
const media = process.env.MEDIA_ORIGIN ?? 'http://127.0.0.1:1337';

/**
 * The blog answers at kmerhosting.com/blog (English) and kmerhosting.com/<language>/blog, so it has
 * no basePath: its pages live under app/(en)/blog and app/(intl)/[locale]/blog. Its own files stay
 * under /blog: public files in public/blog, and Next.js files at /blog/_next (assetPrefix), which this
 * server maps back to /_next. Nginx only has to send /blog and /<language>/blog here.
 */
const nextConfig: NextConfig = {
  // The release archive holds server.js and only the packages it needs (scripts/package-web.sh).
  output: 'standalone',
  outputFileTracingRoot: import.meta.dirname,
  // Read from the disk by the picture of a shared page.
  outputFileTracingIncludes: {
    '/blog/share/\\[name\\]': ['./src/styles/fonts/google-sans-flex-latin-*-normal.woff', './src/styles/fonts/share/*', './public/blog/brand/logo-white-transparent.png'],
  },
  assetPrefix: '/blog',
  poweredByHeader: false,
  compress: true,
  // The service may not write in the build folder: refreshed pages stay in memory.
  experimental: { isrFlushToDisk: false },
  async rewrites() {
    return {
      beforeFiles: [{ source: '/blog/_next/:path+', destination: '/_next/:path+' }],
      afterFiles: [{ source: '/blog/media/:path*', destination: `${media}/uploads/:path*` }],
      fallback: [],
    };
  },
};

export default nextConfig;
