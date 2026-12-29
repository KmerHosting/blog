#!/usr/bin/env bash
# Installs a release of a KmerHosting service on its server, with no compiler there. The same script
# as KmerHosting/forum, with three more settings for the two services of the blog: KH_SAME_CONTENT,
# KH_BY_HAND and KH_AFTER.
#
#   release-deploy.sh /etc/kmerhosting/<service>.release.env [tag]
#   release-deploy.sh /etc/kmerhosting/<service>.release.env /root/<asset>.tar.gz
#
# The settings file (deploy/blog-web.release.env, deploy/blog-cms.release.env) names the repository, the release
# asset, where releases are unpacked and how the live build is switched. Each run:
#   1. finds the release tag (the latest one, or the tag given),
#   2. downloads the asset and its .sha256 (KH_TOKEN_FILE set: through the GitHub API), or takes the
#      archive given and the .sha256 next to it,
#   3. checks the SHA-256 and unpacks into <releases>/<tag>,
#   4. switches the live build in one rename (a symlink, or the binary), restarts the services,
#   5. checks the health URL, and on failure switches back and restarts the previous build.
# A release whose asset is not uploaded yet is skipped (exit 0); the next run picks it up.
# An archive given by its path is installed as <version>+<commit>, so that it never takes the place
# of the published release of the same version.
set -Eeuo pipefail
umask 022

config="${1:?usage: release-deploy.sh <settings file> [tag | archive.tar.gz]}"
[[ "${EUID:-$(id -u)}" -eq 0 ]] || { echo "Run as root." >&2; exit 1; }
[[ -f "$config" ]] || { echo "Settings file not found: $config" >&2; exit 1; }
# shellcheck disable=SC1090
. "$config"

: "${KH_REPO:?KH_REPO is not set (owner/name)}"
: "${KH_ASSET:?KH_ASSET is not set}"
: "${KH_BINARY:?KH_BINARY is not set}"
: "${KH_RELEASES_DIR:?KH_RELEASES_DIR is not set}"
: "${KH_SERVICES:?KH_SERVICES is not set}"
: "${KH_HEALTH_URL:?KH_HEALTH_URL is not set}"
KH_MODE="${KH_MODE:-link}"            # link: KH_LINK -> <release>[/KH_LINK_SUBDIR]; bin: copy to KH_BIN_PATH
KH_KEEP="${KH_KEEP:-3}"
KH_HEALTH_TRIES="${KH_HEALTH_TRIES:-30}"
KH_TOKEN_FILE="${KH_TOKEN_FILE:-}"    # private repository: a file of root that holds only a read token
# 1: the release also has a <asset>.content file; when it is the same as the CONTENT of the live build,
# nothing is downloaded or restarted, and the release counts as installed.
KH_SAME_CONTENT="${KH_SAME_CONTENT:-0}"
# 1: the latest release is never installed by itself, only a tag or an archive given by hand. With
# KH_SAME_CONTENT, a release that does not change this service still counts as installed.
KH_BY_HAND="${KH_BY_HAND:-0}"
# The releases folder of a service that goes first: the latest release waits until that service has it
# (a tag given by hand does not wait).
KH_AFTER="${KH_AFTER:-}"
tag="${2:-${KH_TAG:-latest}}"
[[ "$tag" == latest ]] || { KH_AFTER=""; KH_BY_HAND=0; }
gh="${KH_GITHUB:-https://github.com}"           # these three are overridable for tests only
api="${KH_GITHUB_API:-https://api.github.com}"
locks="${KH_LOCK_DIR:-/run/lock}"

version_re='^v?[0-9]+\.[0-9]+\.[0-9]+([.+-][0-9A-Za-z.+-]+)?$'
[[ "$tag" == latest || "$tag" == */* || "$tag" =~ $version_re ]] || { echo "Not a release tag: $tag" >&2; exit 1; }
[[ "$KH_REPO" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]] || { echo "Invalid KH_REPO: $KH_REPO" >&2; exit 1; }
case "$KH_MODE" in
  link) : "${KH_LINK:?KH_LINK is not set}" ;;
  bin) : "${KH_BIN_PATH:?KH_BIN_PATH is not set}" ;;
  *) echo "KH_MODE must be link or bin" >&2; exit 1 ;;
esac

name="$(basename "$config" .env)"
exec 9>"$locks/kh-release-${name//[^A-Za-z0-9._-]/_}.lock"
flock -n 9 || { echo "Another deployment of $name is running."; exit 0; }

log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*"; }

work="$(mktemp -d)"     # readable by root only
trap 'rm -rf -- "$work"' EXIT

# The token goes from its file to curl through a file of $work: never on a command line, where every
# process can read it, and never in the output.
if [[ -n "$KH_TOKEN_FILE" && "$tag" != */* ]]; then
  [[ -f "$KH_TOKEN_FILE" ]] || { echo "Token file not found: $KH_TOKEN_FILE" >&2; exit 1; }
  [[ "$(stat -Lc '%u %a' "$KH_TOKEN_FILE")" =~ ^0\ [46]00$ ]] || { echo "$KH_TOKEN_FILE must belong to root, mode 0600." >&2; exit 1; }
  [[ "$(<"$KH_TOKEN_FILE")" =~ ^[A-Za-z0-9_]+$ ]] || { echo "$KH_TOKEN_FILE must hold the token and nothing else." >&2; exit 1; }
  (umask 077; printf 'header = "Authorization: Bearer %s"\n' "$(<"$KH_TOKEN_FILE")" > "$work/curl")
fi
github() { curl -sS --retry 3 -K "$work/curl" -H 'X-GitHub-Api-Version: 2022-11-28' "$@"; }
# release_field tag | asset <name>: from the release that the API described.
release_field() {
  python3 -I -c '
import json, sys
release = json.load(open(sys.argv[1]))
if sys.argv[2] == "tag":
    print(release["tag_name"])
else:
    print(next((a["id"] for a in release["assets"] if a["name"] == sys.argv[3] and a["state"] == "uploaded"), ""))
' "$work/release.json" "$@"
}

archive=""
if [[ "$tag" == */* ]]; then
  archive="$(readlink -f -- "$tag")"
  [[ -f "$archive" && -f "$archive.sha256" ]] || { echo "$tag and $tag.sha256 must both exist." >&2; exit 1; }
  cp -- "$archive" "$work/$KH_ASSET"
  cp -- "$archive.sha256" "$work/$KH_ASSET.sha256"
elif [[ -n "$KH_TOKEN_FILE" ]]; then
  where=latest
  [[ "$tag" == latest ]] || where="tags/$tag"
  code="$(github -o "$work/release.json" -w '%{http_code}' "$api/repos/$KH_REPO/releases/$where")"
  [[ "$code" == 200 ]] || { echo "GitHub answered $code for the release $tag of $KH_REPO: does it exist, and may the token read the repository?" >&2; exit 1; }
  tag="$(release_field tag)"
elif [[ "$tag" == latest ]]; then
  url="$(curl -fsSLI -o /dev/null -w '%{url_effective}' "$gh/$KH_REPO/releases/latest")"
  tag="${url##*/}"
fi

check_sum() {
  local listed
  read -r _ listed < "$work/$KH_ASSET.sha256"
  [[ "${listed#\*}" == "$KH_ASSET" ]] || { echo "$KH_ASSET.sha256 names another file: $listed" >&2; exit 1; }
  (cd "$work" && sha256sum --check --strict --quiet "$KH_ASSET.sha256") || { echo "SHA-256 mismatch for $KH_ASSET." >&2; exit 1; }
}
if [[ -n "$archive" ]]; then
  check_sum
  # What it is, from the archive itself: v1.0.0+0aa530ab1c2d.
  tag="$(tar -xzOf "$work/$KH_ASSET" ./VERSION)+$(tar -xzOf "$work/$KH_ASSET" ./COMMIT | cut -c1-12)"
fi
[[ "$tag" =~ $version_re ]] || { echo "No release found (got '$tag')." >&2; exit 1; }

install -d -m 0755 "$KH_RELEASES_DIR"
state="$KH_RELEASES_DIR/.deployed-tag"
deployed=""
[[ -f "$state" ]] && deployed="$(<"$state")"
if [[ "$tag" == "$deployed" && "${KH_FORCE:-0}" != 1 ]]; then
  log "$name is already at $tag."
  exit 0
fi
# A tag that failed its health check here is not retried on every run (each try restarts the
# service); run with KH_FORCE=1 to try it again.
if [[ -f "$state.failed" && "$(<"$state.failed")" == "$tag" && "${KH_FORCE:-0}" != 1 ]]; then
  log "$tag failed here before; skipped (KH_FORCE=1 to retry)."
  exit 0
fi

if [[ -n "$KH_AFTER" && -f "$KH_AFTER/.deployed-tag" && "$(<"$KH_AFTER/.deployed-tag")" != "$tag" ]]; then
  log "$name waits: $KH_AFTER is not at $tag yet."
  exit 0
fi

if [[ -z "$archive" && -z "$KH_TOKEN_FILE" && "$KH_SAME_CONTENT" == 1 && "${KH_FORCE:-0}" != 1 && -f "${KH_LINK:-}/CONTENT" ]] \
  && curl -fsSL --retry 3 -o "$work/content" "$gh/$KH_REPO/releases/download/$tag/$KH_ASSET.content" \
  && cmp -s "$work/content" "$KH_LINK/CONTENT" && curl -fs --max-time 5 -o /dev/null "$KH_HEALTH_URL"; then
  printf '%s\n' "$tag" > "$state.new" && mv -f "$state.new" "$state"
  log "$name: nothing changed in $tag, the live build stays."
  exit 0
fi
if [[ "$KH_BY_HAND" == 1 ]]; then
  log "$name: $tag changes this service, or its files are not there yet. Install it by hand: $(basename "$0") $config $tag"
  exit 0
fi

if [[ -n "$archive" ]]; then
  log "Took $archive ($tag), SHA-256 checked."
else
  for file in "$KH_ASSET" "$KH_ASSET.sha256"; do
    if [[ -n "$KH_TOKEN_FILE" ]]; then
      id="$(release_field asset "$file")"
      code=404
      # GitHub sends the download to another host; curl does not send the token there.
      [[ -z "$id" ]] || code="$(github -L -H 'Accept: application/octet-stream' -o "$work/$file" -w '%{http_code}' "$api/repos/$KH_REPO/releases/assets/$id")"
    else
      code="$(curl -sSL --retry 3 -o "$work/$file" -w '%{http_code}' "$gh/$KH_REPO/releases/download/$tag/$file")"
    fi
    if [[ "$code" == 404 ]]; then
      log "$tag has no $file yet (the build may still be running); nothing changed."
      exit 0
    fi
    [[ "$code" == 200 ]] || { echo "Download of $file failed (HTTP $code)." >&2; exit 1; }
  done
  check_sum
  log "Downloaded $KH_ASSET of $tag, SHA-256 checked."
fi
rm -f -- "$work/curl"

release="$KH_RELEASES_DIR/$tag"
rm -rf -- "$release.new"
install -d -m 0755 "$release.new"
tar --no-same-owner --no-same-permissions -xzf "$work/$KH_ASSET" -C "$release.new"
[[ -x "$release.new/bin/$KH_BINARY" ]] || { rm -rf -- "$release.new"; echo "The asset has no bin/$KH_BINARY." >&2; exit 1; }
chmod -R a+rX "$release.new"
chmod 0755 "$release.new/bin/$KH_BINARY"
inside() { [[ -n "$1" && ( "$1" == "$2" || "$1" == "$2"/* ) ]]; }
if [[ -d "$release" ]] && ! inside "$(readlink -f "${KH_LINK:-/nonexistent}")" "$(readlink -f "$release")"; then
  rm -rf -- "$release"
fi
[[ -d "$release" ]] || mv -T "$release.new" "$release"
rm -rf -- "$release.new"

health() {
  local i
  for ((i = 1; i <= KH_HEALTH_TRIES; i++)); do
    if curl -fs --max-time 5 -o /dev/null "$KH_HEALTH_URL"; then return 0; fi
    sleep 2
  done
  return 1
}

# A restart that fails is a failed release, not the end of this script: it still has to switch back.
restart() {
  # shellcheck disable=SC2086
  systemctl reset-failed $KH_SERVICES 2>/dev/null || true
  # shellcheck disable=SC2086
  systemctl restart $KH_SERVICES
}

previous=""
if [[ "$KH_MODE" == link ]]; then
  [[ -e "$KH_LINK" ]] && previous="$(readlink -f "$KH_LINK")"
  ln -sfn "$release${KH_LINK_SUBDIR:+/$KH_LINK_SUBDIR}" "$KH_LINK.new"
  mv -Tf "$KH_LINK.new" "$KH_LINK"
else
  if [[ -f "$KH_BIN_PATH" ]]; then
    cp -a "$KH_BIN_PATH" "$KH_BIN_PATH.previous"
    previous="$KH_BIN_PATH.previous"
  fi
  install -m 0755 "$release/bin/$KH_BINARY" "$KH_BIN_PATH.new"
  mv -f "$KH_BIN_PATH.new" "$KH_BIN_PATH"
fi
log "Switched $name to $tag; restarting $KH_SERVICES."

if restart && health; then
  printf '%s\n' "$tag" > "$state.new" && mv -f "$state.new" "$state"
  rm -f -- "$state.failed"
  log "$name $tag is healthy ($KH_HEALTH_URL)."
else
  log "$name $tag failed its health check; switching back."
  printf '%s\n' "$tag" > "$state.failed"
  if [[ -n "$previous" ]]; then
    if [[ "$KH_MODE" == link ]]; then
      ln -sfn "$previous" "$KH_LINK.new" && mv -Tf "$KH_LINK.new" "$KH_LINK"
    else
      cp -a "$previous" "$KH_BIN_PATH.new" && mv -f "$KH_BIN_PATH.new" "$KH_BIN_PATH"
    fi
    if restart && health; then log "The previous build is back and healthy."; else log "The previous build is not healthy either: check journalctl."; fi
  else
    log "There is no previous build to go back to: check journalctl."
  fi
  exit 1
fi

# Keep the newest releases; the live and the previous one always stay.
live="$(readlink -f "${KH_LINK:-$release}")"
find "$KH_RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d ! -name '*.new' -printf '%T@ %p\n' | sort -rn \
  | tail -n "+$((KH_KEEP + 1))" | cut -d' ' -f2- | while read -r old; do
    dir="$(readlink -f "$old")"
    inside "$live" "$dir" || inside "$previous" "$dir" || rm -rf -- "$old"
  done
