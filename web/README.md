# The blog's web server

Next.js, at `kmerhosting.com/blog` and `kmerhosting.com/<language>/blog`. The articles come from the CMS (`../cms`).

```bash
npm ci
node scripts/mock-cms.mjs 1338 --full &                      # a stand-in for the CMS, with sample articles
STRAPI_INTERNAL_URL=http://127.0.0.1:1338 npm run dev
npm run check                                                # everything CI checks
```

Settings: `.env.example`.

## Search

The button of the header, Ctrl or Cmd and K, or `/` open a window that searches the blog in the language of the page.

- `GET /blog/search-index/<language>` (`src/lib/search-index.ts`) gives the published pages of one language: address, title,
  summary, section, headings, text. It is made from the CMS, kept in memory, and checked again after 30 seconds: an article
  published, renamed, unpublished or deleted changes the search within about a minute. No draft and no other field is in it.
- The browser loads it when the search opens, never before, and searches it itself (`src/lib/search.ts`). What the reader
  types is not sent, stored or counted, and no page exists for a question.
- Size: about 40 articles make 240 to 520 KB, 85 to 125 KB once compressed. The server writes a warning in its log when one
  language passes 1,000,000 characters (about 150 articles). It is then time to search on the server.
- Statistics: `search_open`, `search_empty` and `search_select` (with the place of the result, by range), given to `/visits.js`
  as a `kh:search` event of the document. Nothing listens before the reader allows audience measurement.

**To switch it off**, set `BLOG_SEARCH=off` in the settings of the web service (`web.env`) and restart it. The button and the files
disappear; the pages kept by browsers or made before the restart lose the button at their next refresh (a minute). Remove the
line and restart to bring it back.

## For programs

`/blog/llms.txt` lists the published English articles with their summaries, and the addresses of the other languages.
`/blog/rss.xml` and `/blog/sitemap.xml` are made from the same source.
