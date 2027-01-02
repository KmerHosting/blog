# Translating the blog

The blog is written in English and can be read in the 26 languages of kmerhosting.com. An agent
(Claude, run by the blog's owner) writes translations as **drafts**. A person reads each one and
publishes it in Strapi. Nothing is ever published automatically, and a language that nobody has
reviewed stays offline.

## How a language goes live

- English pages: `kmerhosting.com/blog/...` (unchanged).
- Other languages: `kmerhosting.com/fr/blog/...`, `/zh-Hans/blog/...`, and so on.
- A language appears on the site only once at least one article is **published** in it. Until then
  its pages answer 404 and it is in no sitemap and no language menu.
- An article page in a language exists only when that translation is published. The lists of a live
  language show its translated articles first, then the English articles, marked "EN".
- The page texts and the About page of a language are used only when their translation is marked
  **reviewed**. Until then the blog shows its built-in interface texts for that language.

## One-time setup (owner)

1. In Strapi, **Settings > API Tokens > Create new API Token**: name `translation agent`, duration
   unlimited, type **Custom**. Under **Translation**, tick only `listArticles`, `readArticle`,
   `writeArticle`, `readSingle` and `writeSingle`. Nothing else.
2. Give the token to the agent as `BLOG_TRANSLATION_TOKEN`. It can read the English text and write
   drafts, nothing more: it cannot publish, delete, or change English articles.

## The agent's work

On the VPS, from `/var/lib/blog.kmerhosting.com/cms/current/app` (Node 24):

```bash
export BLOG_CMS_URL=http://127.0.0.1:1337 BLOG_TRANSLATION_TOKEN=...
node scripts/translation.mjs status fr                 # what is missing, outdated, waiting for review
node scripts/translation.mjs export fr /tmp/blog-fr    # one JSON file per article to translate
# translate each file in place (rules below)
node scripts/translation.mjs import fr /tmp/blog-fr/*.json
node scripts/translation.mjs export-page fr page-texts /tmp/blog-fr/page-texts.json
node scripts/translation.mjs import-page fr page-texts /tmp/blog-fr/page-texts.json   # same for "about"
```

`export` gives only articles that are missing or **outdated** (the English text changed after the
translation was written); `--all` gives every article.

### Rules for a translation

- Translate the values of `title`, `excerpt`, `seoTitle`, `seoDescription`, `coverCredit`,
  `coverAlt` (what the cover shows, for readers who do not see it) and the `text` of the text nodes in `content`.
  When the English article has no `coverAlt`, write one from the text of its picture in the Media Library. Write naturally for a reader of that language; do not
  translate word by word.
- Keep the structure of `content`: the same blocks in the same order, the same links (`url`),
  pictures, list items, inline code and code blocks. The CMS refuses a file that changes them.
  Bold, italics and how a sentence is split into text nodes may change.
- Product names and technical terms stay in English: KmerHosting, VPS, LXC, KVM, DNS, SSH, cPanel,
  DirectAdmin, command names, file paths.
- `slug`: for languages written in latin letters (fr, es, pt, de, id, it, tr, vi, nl, pl), a short
  translated slug in lower-case ASCII with dashes (`quest-ce-quun-vps`). For every other language,
  keep the English slug. A slug must not be used by another article of the same language.
- `readingTime`: adjust if the translation is clearly longer or shorter.
- Leave `documentId`, `locale` and `sourceUpdatedAt` as they are.

Every import saves a draft marked **to review**. Importing again replaces the draft; a published
translation stays as it is until someone publishes the new draft.

## Review and publication (owner)

- **Articles**: Content Manager > Articles, pick the language at the top, open the article, read it
  (**Open preview** shows it on the blog before it is online), then **Publish**. Publishing marks
  the translation as reviewed. The admin itself is described in [ADMIN.md](ADMIN.md).
- **Page texts / About page**: pick the language, read, set **Translation status** to `reviewed`
  and save. These two pages have no draft: they are used as soon as they are marked reviewed.
- An outdated translation keeps showing its published version until a new draft is published.
