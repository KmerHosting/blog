#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/blog.kmerhosting.com}"
WEB_DIR="${WEB_DIR:-$APP_DIR/web}"
CMS_DIR="${CMS_DIR:-$APP_DIR/cms}"
WEB_SERVICE="${WEB_SERVICE:-blog.kmerhosting.com-web.service}"
CMS_SERVICE="${CMS_SERVICE:-blog.kmerhosting.com-cms.service}"
HEALTH_URL="${HEALTH_URL:-https://kmerhosting.com/blog}"
BRANCH="${BRANCH:-main}"
STATE_DIR="${STATE_DIR:-/var/lib/kmerhosting-blog}"
DEPLOYED_SHA_FILE="$STATE_DIR/deployed-sha"
FAILED_SHA_FILE="$STATE_DIR/failed-sha"

if [[ "${EUID}" -ne 0 ]]; then
  exec sudo -- "$0" "$@"
fi

# The systemd services run Strapi with Node 24. Native SQLite modules must be
# installed with the same Node ABI; the host also has a newer Node in /usr/local.
NODE_BIN_DIR="${NODE_BIN_DIR:-/root/.nvm/versions/node/v24.18.0/bin}"
[[ -x "$NODE_BIN_DIR/node" && -x "$NODE_BIN_DIR/npm" ]] || {
  echo "Required deployment Node runtime not found: $NODE_BIN_DIR" >&2
  exit 1
}
export PATH="$NODE_BIN_DIR:$PATH"

for path in "$APP_DIR" "$WEB_DIR" "$CMS_DIR"; do
  [[ -d "$path" ]] || { echo "Directory not found: $path" >&2; exit 1; }
done
for file in "$WEB_DIR/package-lock.json" "$CMS_DIR/package-lock.json"; do
  [[ -f "$file" ]] || { echo "Lockfile not found: $file" >&2; exit 1; }
done
systemctl cat "$WEB_SERVICE" >/dev/null || { echo "Service not found: $WEB_SERVICE" >&2; exit 1; }
systemctl cat "$CMS_SERVICE" >/dev/null || { echo "Service not found: $CMS_SERVICE" >&2; exit 1; }

cd "$APP_DIR"
install -d -m 0755 "$STATE_DIR" /run/lock
exec 9>"/run/lock/blog.kmerhosting.com-deploy.lock"
flock -n 9 || { echo "Another blog deployment is running."; exit 0; }
git diff --quiet --ignore-submodules -- web cms || {
  echo "Refusing to deploy with local application changes in $APP_DIR" >&2
  exit 1
}
git fetch --prune origin "$BRANCH"
target_sha="$(git rev-parse "origin/$BRANCH")"
# --check builds the new version beside the live one and stops there: nothing live is touched.
check_only=0
if [[ "${1:-}" == "--check" ]]; then check_only=1; fi

LOCAL_WEB_URL="${LOCAL_WEB_URL:-http://127.0.0.1:3000/blog}"
healthy() {
  curl --fail --silent --max-time 5 "$LOCAL_WEB_URL" >/dev/null && \
  systemctl is-active --quiet "$WEB_SERVICE" && systemctl is-active --quiet "$CMS_SERVICE" && \
    curl --fail --silent --show-error --max-time 10 "$HEALTH_URL" >/dev/null
}

live="$STATE_DIR/previous"
# A run stopped in the middle of the swap (power cut) left live parts aside: put them back first.
# The marker is removed as soon as the new version is confirmed.
restore_previous() {
  local part
  for part in web/node_modules web/.next cms/node_modules cms/dist; do
    [[ -d "$live/$part" ]] || continue
    rm -rf -- "${APP_DIR:?}/$part"
    mv "$live/$part" "$APP_DIR/$part"
  done
  rm -rf -- "$live"
}
if [[ -f "$live/swapping" ]]; then
  echo "The last run was interrupted during the swap; putting the previous version back." >&2
  systemctl stop "$WEB_SERVICE" "$CMS_SERVICE"
  restore_previous
  systemctl restart "$CMS_SERVICE" "$WEB_SERVICE"
fi
rm -rf -- "$live"

if (( ! check_only )); then
  if [[ -f "$DEPLOYED_SHA_FILE" && "$(<"$DEPLOYED_SHA_FILE")" == "$target_sha" ]] && healthy; then
    echo "Blog is already deployed at ${target_sha:0:12}."
    exit 0
  fi
  # A version that failed is tried again after one hour, not every two minutes.
  if [[ -f "$FAILED_SHA_FILE" && "$(<"$FAILED_SHA_FILE")" == "$target_sha" ]] && \
     [[ -z "$(find "$FAILED_SHA_FILE" -mmin +60)" ]] && healthy; then
    echo "Version ${target_sha:0:12} failed less than an hour ago; the blog keeps the current one."
    exit 0
  fi
fi

# The blog stays online while the new version is built in this folder (same disk, so the final
# move is instant). No backup: the previous version is deleted once the new one answers.
build="$STATE_DIR/build"
swapped=0
failed() {
  trap - ERR
  if (( swapped )); then
    echo "Blog deployment failed; putting the previous version back." >&2
    systemctl stop "$WEB_SERVICE" "$CMS_SERVICE" || true
    git reset --keep "$previous_sha" || true
    restore_previous
    systemctl restart "$CMS_SERVICE" "$WEB_SERVICE" || true
  else
    echo "The new version could not be built; the blog was not touched." >&2
  fi
  rm -rf -- "$build"
  if (( ! check_only )); then printf '%s\n' "$target_sha" > "$FAILED_SHA_FILE"; fi
  exit 1
}
trap failed ERR

deployed_sha="$(cat "$DEPLOYED_SHA_FILE" 2>/dev/null || true)"
# The CMS is rebuilt and restarted only when its files changed.
parts=(web/node_modules web/.next)
services=("$WEB_SERVICE")
if (( check_only )) || ! git diff --quiet "$deployed_sha" "$target_sha" -- cms || \
   [[ ! -d "$CMS_DIR/node_modules" || ! -d "$CMS_DIR/dist" ]] || ! systemctl is-active --quiet "$CMS_SERVICE"; then
  parts+=(cms/node_modules cms/dist)
  services=("$CMS_SERVICE" "$WEB_SERVICE")
fi

rm -rf -- "$build"
install -d -m 0700 "$build"
git archive "$target_sha" web cms | tar -x -C "$build"
cp -p "$WEB_DIR/.env.production" "$build/web/"
cp -p "$CMS_DIR/.env" "$build/cms/"

# Low priority: the other sites of this server come first.
renice -n 10 -p $$ >/dev/null

cd "$build/web"
npm ci
npm run audit:carbon
npm run lint
npx tsc --noEmit
CI_STRAPI_PORT=1338 npm run build:ci

if (( ${#services[@]} == 2 )); then
  cd "$build/cms"
  npm ci
  npm run build
fi
cd "$APP_DIR"
for part in "${parts[@]}"; do
  [[ -d "$build/$part" ]] || { echo "Missing after the build: $part" >&2; false; }
done

if (( check_only )); then
  trap - ERR
  echo "Build of ${target_sha:0:12} is correct, kept in $build. The blog was not touched."
  exit 0
fi

previous_sha="$(git rev-parse HEAD)"
mkdir -p "$live/web" "$live/cms"
touch "$live/swapping"
swapped=1
git merge --ff-only "$target_sha"
systemctl stop "${services[@]}"
for part in "${parts[@]}"; do
  if [[ -d "$APP_DIR/$part" ]]; then mv "$APP_DIR/$part" "$live/$part"; fi
  mv "$build/$part" "$APP_DIR/$part"
done
systemctl restart "${services[@]}"
for attempt in $(seq 1 60); do
  if healthy 2>/dev/null; then break; fi
  [[ "$attempt" -lt 60 ]] || { echo "Health check did not become ready: $HEALTH_URL" >&2; false; }
  sleep 1
done
trap - ERR
printf '%s\n' "$target_sha" > "$DEPLOYED_SHA_FILE"

# The pages were built against an empty stand-in CMS (build:ci), so the lists read "No articles yet"
# until each page is visited once and rebuilt from the real CMS. Visit them now, not the first reader.
WARM_BASE="${LOCAL_WEB_URL%/blog}"
warm_pages() {
  local path
  for path in /blog /blog/news /blog/guides /blog/stories /blog/about /blog/sitemap.xml; do
    curl --silent --output /dev/null --max-time 20 "$WARM_BASE$path" || true
  done
  for path in fr es pt de zh-Hans zh-Hant ar hi bn id ja ru it ko tr vi ur nl pl fa ta te mr gu pa; do
    for page in "" /news /guides /stories /about; do
      curl --silent --output /dev/null --max-time 20 "$WARM_BASE/$path/blog$page" || true
    done
  done
}
warm_pages
# A page built less than a minute ago is kept as it is: visit again once it is old enough.
sleep 65
warm_pages
sleep 5
if curl --silent --max-time 20 "$WARM_BASE/blog/news" | grep -q 'class="np-empty"'; then
  echo "Warning: /blog/news still lists no article after the warm-up." >&2
fi
rm -rf -- "$live" "$build" "$FAILED_SHA_FILE"

echo "Deployed blog commit: ${target_sha:0:12}"
echo "Restarted: ${services[*]}"
echo "Health check: $HEALTH_URL"
