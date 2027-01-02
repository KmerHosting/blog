# The blog's admin (Strapi)

The admin is at `https://blog.kmerhosting.com/admin`. It is Strapi 5 with the KmerHosting logo and
blue, and the blog's own labels and help texts on every field. Nothing in it is forked: it is set up
in three places of the CMS.

| What | Where |
| --- | --- |
| Logo, colours, French, "KmerHosting Blog" instead of "Strapi", no tutorials or release notes | `cms/src/admin/app.tsx` |
| Labels, help texts, order of the fields, list columns of Article, Page texts, About page | `cms/src/content-manager-layout.ts` (written once at start) |
| Preview button, no satisfaction survey or Enterprise adverts | `cms/config/admin.ts` |

## Admin in French

Bottom left, your initials > **Profile** > **Interface language** > **Français**. The field labels and
help texts are in French in both languages of the admin.

## Writing an article

**Content Manager > Articles > Create new entry.** The fields come in the order of an article: title
and section, address and subject, summary, the three pictures with their alternative text and credit, the text, author / reading
time / featured, then the two Google fields. Each field says under it what it is for.

- **Adresse (slug)** is filled from the title; check it before the first publication, and do not
  change it afterwards (the old address would break).
- **Texte de l'article**: H2 headings make the table of contents beside the article. Photos are added
  with the image block; their caption is the "caption" of the file in the Media Library.
- **Save** keeps a draft; **Publish** puts it online about a minute later.

The list of articles shows the title, section, subject, translation status and last change, newest
change first, with Strapi's own columns for the status (draft / published) and the languages the
article exists in.

The layout was written once, when this version first started. You can change it in the admin
(**Configure the view** in the list or edit view): it will not be overwritten. A developer who changes
`cms/src/content-manager-layout.ts` raises its `VERSION` so the new layout is written once, over the
current one.

## Links and buttons

- Write the English address of pages of kmerhosting.com, of the documentation and of other articles, in
  every language. The blog opens the version of the reader's language when there is one.
- A paragraph that holds only one link, to `https://dash.kmerhosting.com/...` or to
  `https://kmerhosting.com/migrate`, is shown as a button. Anywhere else it stays a link.

## One picture for each screen

An article has three pictures, side by side in the form. The blog shows the one that fits the reader's
screen, on the home page and at the top of the article.

| Field | Size | Shown on |
| --- | --- | --- |
| **Image PC** (`cover`) | 1920 × 1280 | Computers, the cards, the picture of a shared link |
| **Image tablette** (`coverTablet`) | 1600 × 1200 | Tablets |
| **Image mobile** (`coverMobile`) | 1080 × 1350 | Phones |

- Pictures are optional. Without any, the article shows its title and summary as text everywhere, and the
  picture of a shared link is drawn with the title.
- When only the tablet or the phone picture is empty, the PC picture takes its place, whole.
- On phones the title is written over the lower part of the picture: keep the bottom 40% quiet, with no
  words or faces there.
- The pictures are shared by every language of the article.

### The pictures of the articles written before

`cms/scripts/screen-images.mjs` makes the two missing pictures from the PC one. What it keeps of each
cover is in `screen-images.json`, by English address. It fills empty fields only, on the draft and the
published version of every language, changes no text and no date, and publishes nothing; running it again
does nothing more. On the server, once the release with the new fields is installed:

```sh
cd /var/lib/blog.kmerhosting.com/cms/current/app
unit=blog.kmerhosting.com-cms.service; data=/var/lib/blog.kmerhosting.com/data
# As the user of the service, with its settings. Use the Node.js 24 of the service if `node` is another one.
images() { sudo -u "$(systemctl show -p User --value "$unit")" env ENV_PATH=/etc/blog.kmerhosting.com/cms.env DATABASE_FILENAME="$data/data.db" PUBLIC_DIR="$data/public" node scripts/screen-images.mjs "$@"; }

images preview /tmp/blog-screens      # the pictures in a folder, to look at; changes nothing
systemctl stop "$unit"                # the admin is closed for a moment, the blog stays online
cp -p "$data/data.db" /root/blog-before-images.db
images apply
systemctl start "$unit"
```

The CMS is stopped because the script opens its database itself: SQLite takes one writer at a time, and
the API could only fill the fields by publishing the articles again. The blog shows the new pictures
about a minute later. Remove the copy of the database after a look at a few articles.

## Languages and translation status

- **Language selector**: top right of the list and of an article (**English (en)**, **French (fr)**…).
  Pick a language to see or edit that version. The section, subject, author, featured and pictures
  are shared by every language (marked with a "not localized" icon); everything else is per language.
- **Statut de traduction** (translationStatus), on translations only:
  - `to_review`: written by the translation agent (docs/TRANSLATING.md), not read yet. Stays offline.
  - `reviewed`: read by you. Set automatically when you **Publish** a translated article.
- **Articles**: open the translation, read it (and use **Preview**), correct it if needed, then
  **Publish**. That is the review: the article goes online in that language and is marked
  `reviewed`. Nothing is published without you.
- **Page texts / About page** have no Publish button: set **Statut de traduction** to `reviewed` and
  **Save**; the translation is used from then on.
- The date of the English text that a translation was made from (`sourceVersion`) is kept for the
  agent and hidden from the form.

## Preview

With preview set up (below), a saved article has an **Open preview** button in the **Preview** box
of its edit view (right-hand panel). It shows the article on the real blog, as readers will see it,
with tabs for the draft and the published version and a desktop / mobile switch. **Open editor**
puts the form beside it: save there and the preview reloads with the change. **Copy preview link**
gives an address to open in a normal browser tab (it holds the preview secret: keep it to yourself). There, the yellow "Aperçu du brouillon — Draft
preview" bar at the bottom right means you are seeing the draft; **Quitter l'aperçu** goes back to the
published blog. Preview works in every language, including a translation that is not online yet.

How it works: the button opens `https://kmerhosting.com/blog/preview?secret=…&documentId=…&locale=…&status=…`.
The blog checks the secret, turns on Next.js draft mode (a cookie for that browser only) and opens
the article, whose page then reads the draft from the CMS (`GET /api/preview-article`, which answers
only with the same secret in the `x-preview-secret` header, and 404 when no secret is set). Visitors
never see drafts; published pages stay static and cached.

### Setting it up on the VPS

Both services need the same secret; the CMS also needs the blog's address.

```bash
openssl rand -hex 32        # the secret: use the same value twice below
sudo systemctl edit blog.kmerhosting.com-cms.service
#   [Service]
#   Environment=CLIENT_URL=https://kmerhosting.com
#   Environment=PREVIEW_SECRET=<the secret>
sudo systemctl edit blog.kmerhosting.com-web.service
#   [Service]
#   Environment=PREVIEW_SECRET=<the secret>
sudo systemctl restart blog.kmerhosting.com-cms.service blog.kmerhosting.com-web.service
```

(If the services read an `EnvironmentFile`, put the same lines there instead.) `CLIENT_URL` is the
origin of the blog, without `/blog` and without a trailing slash. Without `CLIENT_URL` and
`PREVIEW_SECRET` the CMS shows no Preview button, and `/blog/preview` answers 401.

The admin shows the blog in a frame. Strapi adds `https://kmerhosting.com` to the admin's
Content-Security-Policy (`frame-src`) by itself. The blog sends no header that forbids framing; if
nginx on `kmerhosting.com` adds `X-Frame-Options` to `/blog`, the frame stays empty: replace it, for
the `/blog` and `/<language>/blog` locations only, with
`add_header Content-Security-Policy "frame-ancestors 'self' https://blog.kmerhosting.com" always;`.
**Copy preview link** works in any case.

Keep the secret private: anyone who has it can read drafts. To change it, set a new value in both
services and restart them.
