#!/usr/bin/env bash
# Builds the release archive of the web server, here or in GitHub Actions:
#   scripts/package-web.sh [output directory, default release/]
# writes kmerhosting-blog-web-x86_64-linux.tar.gz and its .sha256. Needs Node.js 24 on x86_64 Linux and
# `npm ci` done in web/. No setting and no content of the blog is needed or kept: the build uses an
# empty CMS, and web.env is read on the server.
#
# In the archive: bin/blog-web, app/ (server.js of Next.js, its packages, pages, public files),
# deploy/, VERSION and COMMIT.
set -Eeuo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=scripts/package-lib.sh
. "$root/scripts/package-lib.sh"
start kmerhosting-blog-web-x86_64-linux.tar.gz "${1:-}"

echo "== build"
(cd "$root/web" && rm -rf .next && npm run build:ci)

echo "== archive"
cp -r "$root/web/.next/standalone" "$stage/app"
rm -rf -- "$stage/app/public"
cp -r "$root/web/public" "$stage/app/public"
cp -r "$root/web/.next/static" "$stage/app/.next/static"
cp "$root/web/scripts/warm.mjs" "$stage/app/"
# These pages were built against an empty CMS. Next.js counts their age from the date of the file: past a
# year it does not show them, so the first reader already gets the real articles.
find "$stage/app/.next/server/app" -type f -exec touch -d 2000-01-01T00:00:00Z {} +
install -D -m 0755 "$root/deploy/bin/blog-web" "$stage/bin/blog-web"
archive

echo "== check: unpacked elsewhere, read-only, it serves the pages and fills them from a CMS"
unpack
chmod -R a-w "$check"
cms="$(free_port)"; port="$(free_port)"
node "$root/web/scripts/mock-cms.mjs" "$cms" & pids+=($!)
env -i PATH="$PATH" PORT="$port" STRAPI_INTERNAL_URL="http://127.0.0.1:$cms" "$check/bin/blog-web" > "$work/server.log" 2>&1 & pids+=($!)
site="http://127.0.0.1:$port"
wait_for "$site/blog"
for page in /blog /blog/news /blog/rss.xml /blog/sitemap.xml /blog/llms.txt /blog/search-index/en; do
  curl -fsS "$site$page" -o "$work/page"
  grep -q 'an-article-of-the-check' "$work/page" || fail "$page does not show the article of the CMS"
done
for _ in $(seq 1 30); do grep -q 'Prepared' "$work/server.log" && break; sleep 1; done
grep -q 'Prepared' "$work/server.log" || fail "the pages were not prepared at start"
style="$(curl -fsS "$site/blog" | grep -oE '/blog/_next/static/[^"]+\.css' | head -n1 || true)"
[[ -n "$style" ]] || fail "no style sheet in /blog"
for file in "$style" /blog/brand/logo-blue-transparent.png; do
  curl -fsS -o /dev/null "$site$file" || fail "$file is not served"
done
curl -fsS "$site/blog/share/home.jpg" | file - | grep -q 'JPEG.*1200x630' || fail "the picture of a shared page"
chmod -R u+w "$check"
finish
