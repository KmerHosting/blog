/** The blog is served under kmerhosting.com/blog. Next adds this prefix to its own links only. */
export const BASE = '/blog';
export const SITE = `https://kmerhosting.com${BASE}`;
/** Address of a blog page or file for plain links, images and Carbon components. */
export const at = (path: string) => (path === '/' ? BASE : path.startsWith('/?') ? `${BASE}${path.slice(1)}` : `${BASE}${path}`);
