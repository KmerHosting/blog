# Putting the languages online

What changes in production when this version of the blog is deployed, in order, and how to go back.

## What changes

- **CMS**: Article, Page texts and About page become translatable (Strapi i18n). At its first start
  Strapi moves every existing entry to the default locale and adds the 26 languages. The 17 English
  articles stay published at the same addresses. New routes under `/api/translation/...` need an
  API token (docs/TRANSLATING.md).
- **Web**: the app no longer uses `basePath`. English pages stay at `/blog/...`; translated pages
  answer at `/<language>/blog/...`. Its own files are still under `/blog` (`/blog/_next`,
  `/blog/media`, pictures).
- A language with no published article sends its addresses to the English page (temporary 307),
  and an unknown language answers 404. Nothing changes for readers until a translation is published.

## Order

1. **Back up the CMS database**: on host84 it is `/opt/blog.kmerhosting.com/cms/var/lib/kmerhosting-blog/data.db` (`DATABASE_FILENAME=var/lib/kmerhosting-blog/data.db`, relative to `cms/`). Use `sqlite3 <db> ".backup '<file>'"` to a new file name, then `PRAGMA integrity_check;` on the copy.
2. **Check the default locale** in Strapi (Settings > Internationalization): it must be
   **English (en)**. The migration puts every existing entry in the default locale.
3. **Deploy the blog** (merge, release, auto-deploy as usual). Check: `/blog`, an article,
   `/blog/sitemap.xml`, `/blog/media/...` pictures.
4. **Nginx** on `kmerhosting.com`: send `/<language>/blog` to the web service, next to the existing
   `/blog` location and with the same proxy settings:

   ```nginx
   location ~ ^/(fr|es|pt|de|zh-Hans|zh-Hant|ar|hi|bn|id|ja|ru|it|ko|tr|vi|ur|nl|pl|fa|ta|te|mr|gu|pa)/blog(?:/|$) {
       proxy_pass http://127.0.0.1:3000;
       # same proxy_set_header lines as the /blog location
   }
   ```

   `nginx -t`, reload, then `curl -I https://kmerhosting.com/fr/blog` answers 307 to `/blog` until
   a French article is published.
5. **Draft preview (optional)**: set `CLIENT_URL=https://kmerhosting.com` and `PREVIEW_SECRET` on the CMS service and the same `PREVIEW_SECRET` on the web service, then restart both (docs/ADMIN.md). Without them the admin simply has no preview button.
6. **Main site** (`KmerHosting/website`): deploy the version that no longer redirects
   `/<language>/blog` to `/blog`. With step 4 in place it no longer receives those addresses.

## Going back

- Web or CMS: redeploy the previous release, then restore the database backup from step 1 (the
  previous CMS version without i18n would delete every translation from the database on start).
- Nginx: remove the `location` of step 4 and reload.
