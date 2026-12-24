import type{NextConfig}from'next';const nextConfig:NextConfig={basePath:'/blog',poweredByHeader:false,compress:true,
  // The service may not write in the build folder: refreshed pages stay in memory.
  experimental:{isrFlushToDisk:false}};export default nextConfig;