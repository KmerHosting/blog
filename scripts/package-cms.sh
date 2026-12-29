#!/usr/bin/env bash
# Builds the release archive of the CMS, here or in GitHub Actions:
#   scripts/package-cms.sh [output directory, default release/]
# writes kmerhosting-blog-cms-x86_64-linux.tar.gz, its .sha256 and its .content. Needs Node.js 24 on
# x86_64 Linux and `npm ci` done in cms/ (SQLite is compiled for this version of Node.js).
#
# In the archive: bin/blog-cms, app/ (the built CMS and its packages), deploy/, VERSION, COMMIT and
# CONTENT. The database and the public folder, which holds the uploaded files, are outside the releases.
# CONTENT changes only when the CMS does: a server keeps the CMS it has when the release has the same.
set -Eeuo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=scripts/package-lib.sh
. "$root/scripts/package-lib.sh"
start kmerhosting-blog-cms-x86_64-linux.tar.gz "${1:-}"

echo "== build"
(cd "$root/cms" && rm -rf dist && NODE_ENV=production npm run build)

echo "== archive"
mkdir "$stage/app"
for part in package.json package-lock.json tsconfig.json favicon.png config database dist node_modules scripts; do
  cp -r "$root/cms/$part" "$stage/app/"
done
(cd "$stage/app" && npm prune --omit=dev --ignore-scripts --no-audit --no-fund)
find "$stage/app/node_modules" -name '*.map' -type f -delete
rm -rf -- "$stage/app/node_modules/.cache"
install -D -m 0755 "$root/deploy/bin/blog-cms" "$stage/bin/blog-cms"
git -C "$root" ls-tree -r HEAD cms scripts/package-cms.sh scripts/package-lib.sh deploy/bin/blog-cms | sha256sum | cut -d' ' -f1 > "$stage/CONTENT"
archive

echo "== check: unpacked elsewhere, read-only, with a new database"
unpack
data="$work/data"; mkdir -p "$data/public/uploads"; port="$(free_port)"
chmod -R a-w "$check"
cat > "$data/cms.env" <<ENV
HOST=127.0.0.1
PORT=$port
APP_KEYS=check1,check2
API_TOKEN_SALT=check
ADMIN_JWT_SECRET=check
TRANSFER_TOKEN_SALT=check
JWT_SECRET=check
ENCRYPTION_KEY=check
ENV
cms() { env -i PATH="$PATH" HOME="$data" ENV_PATH="$data/cms.env" DATABASE_FILENAME="$data/data.db" PUBLIC_DIR="$data/public" "$@" "$check/bin/blog-cms"; }
if cms > "$work/server.log" 2>&1; then fail "the CMS started without a database"; fi
grep -q 'is missing or empty' "$work/server.log" && [[ ! -e "$data/data.db" ]] || fail "the CMS did not refuse a missing database"
# Twice: the first start creates the tables, the second one is the start of production.
for exists in false true; do
  cms DATABASE_MUST_EXIST="$exists" > "$work/server.log" 2>&1 & pids+=($!)
  wait_for "http://127.0.0.1:$port/_health"
  for page in api/public-articles api/public-article-index api/public-blog-setting api/public-about-page admin/; do
    curl -fsS -o /dev/null "http://127.0.0.1:$port/$page" || fail "/$page does not answer"
  done
  pkill -TERM -P "$!" 2>/dev/null || true; kill "$!" 2>/dev/null || true; wait "$!" 2>/dev/null || true
  for _ in $(seq 1 20); do curl -s -o /dev/null "http://127.0.0.1:$port/_health" || break; sleep 0.5; done
done
chmod -R u+w "$check"
cp "$stage/CONTENT" "$out/$asset.content"
finish
