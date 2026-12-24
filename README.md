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

Articles are managed in Strapi under Content Manager. The initial seed demonstrates hosting, LXC/KVM VPS, email, and database topics. Public content is consumed through /api/public-articles.

## Design

The frontend follows Carbon React components and Carbon spacing patterns with KmerHosting blue #1A73E8 as the brand accent. It intentionally avoids heavy runtime images for fast page loads.
