# KmerHosting Blog

A separate Strapi 5 CMS and Next.js frontend for kmerhosting.com/blog.

## Architecture

- cms/: Strapi 5 content management API and admin panel
- web/: Next.js App Router frontend using Carbon React
- SQLite production data stays on the VPS and is excluded from Git
- Nginx exposes the frontend at / and Strapi at /admin and /api

## Local development

Run the CMS and frontend independently with Node 24. The frontend reads STRAPI_INTERNAL_URL from its environment.

## Production

The VPS uses:
- blog.kmerhosting.com-cms.service on 127.0.0.1:1337
- blog.kmerhosting.com-web.service on 127.0.0.1:3000
- Nginx: kmerhosting.com/blog goes to the web service. blog.kmerhosting.com keeps the CMS and redirects every other address to kmerhosting.com/blog

Create the first Strapi administrator at https://blog.kmerhosting.com/admin/.

## Content

Everything a reader sees is edited in Strapi, under Content Manager, and appears on the site about a minute later:

- **Article**: title, address, summary, section (News, Guides or Stories), big photo, text with photos inside. "Featured" puts the article at the top of the first page.
- **About page**: title, introduction, photo and text.
- **Page texts**: titles and introductions of the first page, News, Guides and Stories, and the footer sentence.

A photo caption is the "caption" of the file in the Media Library. Strapi makes the smaller sizes, and nginx serves them under `/blog/media/`. Nothing is created or published when the CMS starts.

## Design

The frontend follows Carbon React components and Carbon spacing patterns with KmerHosting blue #1A73E8 as the brand accent. It intentionally avoids heavy runtime images for fast page loads.
