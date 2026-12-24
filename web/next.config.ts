import type { NextConfig } from 'next';

// Pictures of the CMS, served under kmerhosting.com/blog/media.
const media = process.env.MEDIA_ORIGIN ?? 'http://127.0.0.1:1337';

const nextConfig: NextConfig = {
  basePath: '/blog',
  poweredByHeader: false,
  compress: true,
  // The service may not write in the build folder: refreshed pages stay in memory.
  experimental: { isrFlushToDisk: false },
  async rewrites() {
    return [{ source: '/media/:path*', destination: `${media}/uploads/:path*` }];
  },
};

export default nextConfig;
