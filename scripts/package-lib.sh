# shellcheck shell=bash
# What package-web.sh and package-cms.sh share. The same commit gives the same archive.
umask 022
fail() { echo "$(basename "$0"): $*" >&2; [[ ! -f "${work:-}/server.log" ]] || cat "$work/server.log" >&2; exit 1; }

# start <asset> [output directory]
start() {
  asset="$1"
  out="${2:-$root/release}"; mkdir -p "$out"; out="$(cd "$out" && pwd)"
  for tool in node npm curl file git; do command -v "$tool" >/dev/null || fail "$tool is missing"; done
  [[ "$(uname -sm)" == "Linux x86_64" && "$(node --version)" == v24.* ]] || fail "needs x86_64 Linux and Node.js 24"
  version="$(<"$root/version.txt")"
  [[ -z "$(git -C "$root" status --porcelain)" || "${KH_ALLOW_DIRTY:-0}" == 1 ]] || fail "commit your changes first (KH_ALLOW_DIRTY=1 to go on)"
  work="$(mktemp -d)"; stage="$work/stage"; mkdir "$stage"
  pids=()
  trap clean EXIT
}
clean() {
  local pid
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  chmod -R u+w "$work" 2>/dev/null || true
  rm -rf -- "$work"
}

archive() {
  local found
  cp -r "$root/deploy" "$stage/deploy"
  rm -rf -- "$stage/deploy/test" "$stage/deploy/bin"
  printf 'v%s\n' "$version" > "$stage/VERSION"
  git -C "$root" rev-parse HEAD > "$stage/COMMIT"
  # Settings and data are on the server only.
  found="$(find "$stage" \( -name '.env' -o -name '.env.*' -o -name '*.db' -o -name '*.sqlite*' \) -not -path '*/node_modules/*' -print)"
  [[ -z "$found" ]] || fail "must not be in the archive: $found"
  tar -C "$stage" --owner=0 --group=0 --numeric-owner --sort=name --mode='u=rwX,go=rX' \
    --clamp-mtime --mtime="@$(git -C "$root" show -s --format=%ct HEAD)" -cf - . | gzip -9n > "$work/$asset"
}

unpack() { check="$work/check"; mkdir "$check"; tar -xzf "$work/$asset" -C "$check"; }
free_port() { node -e 'const s = require("node:net").createServer().listen(0, "127.0.0.1", () => { console.log(s.address().port); s.close(); })'; }
wait_for() { for _ in $(seq 1 60); do curl -fs --max-time 5 -o /dev/null "$1" && return 0; sleep 1; done; fail "$1 does not answer"; }

finish() {
  # The archive first, its checksum last: a server takes both or nothing.
  mv -f "$work/$asset" "$out/$asset"
  (cd "$out" && sha256sum "$asset" > "$asset.sha256")
  echo "v$version: $out/$asset, $(du -h "$out/$asset" | cut -f1)"
}
