#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="${APP_DIR:-/opt/blog.kmerhosting.com}"
WEB_DIR="${WEB_DIR:-$APP_DIR/web}"
CMS_DIR="${CMS_DIR:-$APP_DIR/cms}"
WEB_SERVICE="${WEB_SERVICE:-blog.kmerhosting.com-web.service}"
CMS_SERVICE="${CMS_SERVICE:-blog.kmerhosting.com-cms.service}"
HEALTH_URL="${HEALTH_URL:-https://blog.kmerhosting.com/}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/kmerhosting-blog}"
KEEP_BACKUPS="${KEEP_BACKUPS:-2}"
BRANCH="${BRANCH:-main}"
STATE_DIR="${STATE_DIR:-/var/lib/kmerhosting-blog}"
DEPLOYED_SHA_FILE="$STATE_DIR/deployed-sha"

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
git merge --ff-only "origin/$BRANCH"
current_sha="$(git rev-parse HEAD)"
if [[ -f "$DEPLOYED_SHA_FILE" && "$(<"$DEPLOYED_SHA_FILE")" == "$current_sha" ]] && \
   systemctl is-active --quiet "$WEB_SERVICE" && systemctl is-active --quiet "$CMS_SERVICE" && \
   curl --fail --silent --show-error --max-time 10 "$HEALTH_URL" >/dev/null; then
  echo "Blog is already deployed at ${current_sha:0:12}."
  exit 0
fi

mkdir -p "$BACKUP_DIR"
backup_id="$(date +%Y%m%d-%H%M%S)"
backup_dir="$BACKUP_DIR/$backup_id"
mkdir "$backup_dir"
tar -C "$WEB_DIR" -czf "$backup_dir/web-next.tar.gz" .next
if [[ -d "$CMS_DIR/build" ]]; then
  tar -C "$CMS_DIR" -czf "$backup_dir/cms-build.tar.gz" build
fi

rollback() {
  echo "Blog deployment failed; restoring previous application builds." >&2
  rm -rf -- "$WEB_DIR/.next"
  tar -C "$WEB_DIR" -xzf "$backup_dir/web-next.tar.gz"
  if [[ -f "$backup_dir/cms-build.tar.gz" ]]; then
    rm -rf -- "$CMS_DIR/build"
    tar -C "$CMS_DIR" -xzf "$backup_dir/cms-build.tar.gz"
  fi
  systemctl restart "$CMS_SERVICE" || true
  systemctl restart "$WEB_SERVICE" || true
  exit 1
}
trap rollback ERR

# Do not replace node_modules while a running service is loading from it. This
# also keeps native modules (better-sqlite3) and Next's dependency tree intact.
systemctl stop "$WEB_SERVICE" "$CMS_SERVICE"

cd "$WEB_DIR"
npm ci
npm run audit:carbon
npm run lint
CI_STRAPI_PORT=1338 tsc --noEmit
CI_STRAPI_PORT=1338 npm run build:ci

cd "$CMS_DIR"
npm ci
npm run build

systemctl restart "$CMS_SERVICE"
systemctl restart "$WEB_SERVICE"
systemctl is-active --quiet "$CMS_SERVICE"
systemctl is-active --quiet "$WEB_SERVICE"
for attempt in $(seq 1 30); do
  if curl --fail --silent --show-error --max-time 5 "$HEALTH_URL" >/dev/null; then
    break
  fi
  [[ "$attempt" -lt 30 ]] || { echo "Health check did not become ready: $HEALTH_URL" >&2; exit 1; }
  sleep 2
done
nginx -t
systemctl reload nginx
printf '%s\n' "$current_sha" > "$DEPLOYED_SHA_FILE"
trap - ERR

mapfile -t backups < <(find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r)
for backup in "${backups[@]:$KEEP_BACKUPS}"; do
  rm -rf -- "$BACKUP_DIR/$backup"
done

echo "Deployed blog commit: $(git -C "$APP_DIR" rev-parse --short HEAD)"
echo "Services: $CMS_SERVICE, $WEB_SERVICE"
echo "Health check: $HEALTH_URL"
echo "Rollback backup: $backup_dir"
