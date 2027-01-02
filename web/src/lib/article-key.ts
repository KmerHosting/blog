import { createHash } from 'node:crypto';
import { SOURCE } from '@/lib/i18n';
import type { ArticleWithVersions } from '@/lib/strapi';

/** Public key of each guide of the shared hosting series, by its English address. Statistics name an article by its key only. */
const KEYS: Record<string, string> = {
  'how-much-does-it-cost-to-run-a-website-in-2027': 'da-a01',
  'best-hosting-for-small-php-applications': 'da-a02',
  'directadmin-vs-cpanel-which-one-should-you-choose': 'da-a03',
  'shared-hosting-vs-vps-for-small-websites': 'da-a04',
  'how-to-host-a-website-with-a-free-domain': 'da-a05',
  'how-to-move-from-cpanel-to-directadmin': 'da-a06',
  'how-to-deploy-a-php-and-mysql-website-on-directadmin': 'da-b01',
  'how-to-host-a-react-website-on-shared-hosting': 'da-b02',
  'how-to-deploy-a-vite-project-without-a-vps': 'da-b03',
  'how-to-import-a-mysql-database-using-phpmyadmin': 'da-b04',
  'how-to-host-multiple-websites-on-directadmin': 'da-b05',
  'how-to-configure-php-versions-on-shared-hosting': 'da-b06',
  'how-to-connect-a-domain-to-your-website': 'da-b07',
  'how-to-create-a-professional-business-email': 'da-c01',
  'how-to-build-a-restaurant-website-with-wordpress': 'da-c02',
  'how-to-create-a-website-for-your-small-business': 'da-c03',
  'how-to-create-an-online-portfolio': 'da-c04',
  'how-to-launch-a-wordpress-blog': 'da-c05',
  'how-to-restore-a-website-with-jetbackup': 'da-c06',
};

/**
 * Key of an article, the same in every language: a guide is known by the address of its English
 * version, any other article by the first characters of the hash of its CMS identifier.
 */
export function articleKey(article: Pick<ArticleWithVersions, 'documentId' | 'slug' | 'versions'>) {
  const english = article.versions.find((version) => version.locale === SOURCE)?.slug ?? article.slug;
  if (Object.hasOwn(KEYS, english)) return KEYS[english];
  return article.documentId ? `a-${createHash('sha256').update(article.documentId).digest('hex').slice(0, 8)}` : 'other';
}
