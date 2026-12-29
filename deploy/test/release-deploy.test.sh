#!/usr/bin/env bash
# The two settings files and release-deploy.sh in a temporary root: a stand-in for systemctl starts
# small stand-in builds, a small server stands in for GitHub. Run as root. Nothing here reaches the
# network, /etc, /var/lib or systemd.
set -Eeuo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
[[ "$(id -u)" -eq 0 ]] || { echo "skip  release-deploy.sh runs as root only"; exit 0; }
T="$(mktemp -d)"
clean() { for file in "$T"/run/*.pid; do [[ ! -f "$file" ]] || kill "$(<"$file")" 2>/dev/null || true; done; rm -rf -- "$T"; }
trap clean EXIT
mkdir -p "$T"/{bin,run,etc,hub}
passed=0
ok() { passed=$((passed + 1)); echo "ok    $*"; }
fail() { echo "FAIL  $*" >&2; [[ ! -f "$T/out" ]] || sed 's/^/      /' "$T/out" >&2; exit 1; }
free_port() { python3 -I -c 'import socket; s = socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1])'; }
web="$(free_port)"; cms="$(free_port)"; hub="$(free_port)"

for part in web cms; do
  sed -e "s#/var/lib/blog.kmerhosting.com#$T/var#; s#127.0.0.1:3000#127.0.0.1:$web#; s#127.0.0.1:1337#127.0.0.1:$cms#" \
    "$root/deploy/blog-$part.release.env" > "$T/etc/blog-$part.release.env"
  echo "KH_HEALTH_TRIES=3" >> "$T/etc/blog-$part.release.env"
done

cat > "$T/bin/systemctl" <<SYSTEMCTL
#!/usr/bin/env bash
[[ "\$1" == restart ]] || exit 0
part="\${2#blog.kmerhosting.com-}"; part="\${part%.service}"
echo "\$part" >> "$T/run/restarts"
[[ -f "$T/run/\$part.pid" ]] && { kill "\$(<"$T/run/\$part.pid")" 2>/dev/null; while kill -0 "\$(<"$T/run/\$part.pid")" 2>/dev/null; do sleep 0.05; done; }
port=$web; [[ "\$part" == cms ]] && port=$cms
PORT=\$port "$T/var/\$part/current/bin/blog-\$part" > "$T/run/\$part.log" 2>&1 9>&- &
echo \$! > "$T/run/\$part.pid"
SYSTEMCTL
chmod +x "$T/bin/systemctl"

# make <web|cms> <tag> <content> good|broken: the files of a release on GitHub.
make() {
  local asset="kmerhosting-blog-$1-x86_64-linux.tar.gz" dir="$T/hub/$2" stage; stage="$(mktemp -d "$T/stage.XXXX")"
  mkdir -p "$dir" "$stage/bin"
  if [[ "$4" == good ]]; then
    printf '#!/usr/bin/env python3\nimport http.server, os\nclass H(http.server.BaseHTTPRequestHandler):\n    def do_GET(self):\n        self.send_response(200); self.end_headers(); self.wfile.write(b"%s")\n    def log_message(self, *a): pass\nhttp.server.HTTPServer(("127.0.0.1", int(os.environ["PORT"])), H).serve_forever()\n' "$2" > "$stage/bin/blog-$1"
  else
    printf '#!/bin/sh\nexit 1\n' > "$stage/bin/blog-$1"
  fi
  chmod +x "$stage/bin/blog-$1"
  echo "$2" > "$stage/VERSION"; echo "$3" > "$stage/CONTENT"
  tar -C "$stage" -czf "$dir/$asset" .
  (cd "$dir" && sha256sum "$asset" > "$asset.sha256")
  [[ "$1" == web ]] || echo "$3" > "$dir/$asset.content"
}
latest() { echo "$1" > "$T/hub/latest"; }
cat > "$T/run/hub.py" <<'HUB'
import http.server, os, sys
root = sys.argv[2]
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_HEAD(self): self.do_GET()
    def do_GET(self):
        base = "/KmerHosting/blog/releases/"
        rest = self.path[len(base):]
        if rest == "latest":
            self.send_response(302); self.send_header("Location", base + "tag/" + open(root + "/latest").read().strip()); self.end_headers(); return
        file = os.path.join(root, rest[len("download/"):]) if rest.startswith("download/") else None
        found = rest.startswith("tag/") or (file and os.path.isfile(file))
        self.send_response(200 if found else 404); self.end_headers()
        if file and found and self.command == "GET":
            self.wfile.write(open(file, "rb").read())
            open(root + "/served", "a").write(rest + "\n")
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()
HUB
latest v1.0.0
python3 -I "$T/run/hub.py" "$hub" "$T/hub" & echo $! > "$T/run/hub.pid"
for _ in $(seq 50); do curl -s -o /dev/null "http://127.0.0.1:$hub/" && break; sleep 0.1; done

deploy() { PATH="$T/bin:$PATH" KH_LOCK_DIR="$T/run" KH_GITHUB="http://127.0.0.1:$hub" bash "$root/deploy/release-deploy.sh" "$T/etc/blog-$1.release.env" "${@:2}" > "$T/out" 2>&1; }
answer() { local port="$web"; [[ "$1" == cms ]] && port="$cms"; curl -fs --max-time 3 "http://127.0.0.1:$port/"; }
restarts() { grep -c "^$1$" "$T/run/restarts" || true; }

make web v1.0.0 - good; make cms v1.0.0 A good
deploy web && [[ "$(answer web)" == v1.0.0 ]] || fail "the web server alone, before the CMS is installed this way"
deploy cms && grep -q "by hand" "$T/out" && [[ ! -e "$T/var/cms/current" ]] || fail "the CMS was installed by itself"
deploy cms v1.0.0 && [[ "$(answer cms)" == v1.0.0 ]] || fail "the first CMS"
ok "both are installed without a token, the CMS only when its release is named"

make web v1.1.0 - good; make cms v1.1.0 A good; latest v1.1.0
deploy web && grep -q 'waits' "$T/out" && [[ "$(answer web)" == v1.0.0 ]] || fail "the web server went before the CMS"
ok "the web server waits for the CMS of its release"
deploy cms && grep -q 'nothing changed in v1.1.0' "$T/out" && [[ "$(answer cms)" == v1.0.0 && "$(restarts cms)" == 1 ]] || fail "an unchanged CMS was restarted"
! grep -q 'v1.1.0/.*cms.*gz$' "$T/hub/served" || fail "an unchanged CMS was downloaded"
deploy web && [[ "$(answer web)" == v1.1.0 ]] || fail "v1.1.0 of the web server"
ok "an unchanged CMS is neither downloaded nor restarted"

make web v1.2.0 - good; make cms v1.2.0 B broken; latest v1.2.0
deploy cms && grep -q "by hand" "$T/out" && [[ "$(answer cms)" == v1.0.0 && "$(restarts cms)" == 1 ]] || fail "a changed CMS was installed by itself"
if deploy cms v1.2.0; then fail "a CMS that does not start was accepted"; fi
[[ "$(answer cms)" == v1.0.0 ]] || fail "the previous CMS is not back"
deploy cms v1.2.0 && grep -q 'failed here before' "$T/out" || fail "a failed CMS was tried again"
deploy web && grep -q 'waits' "$T/out" && [[ "$(answer web)" == v1.1.0 ]] || fail "the web server went without its CMS"
ok "a changed CMS waits for a hand; one that fails goes back, and the web server stays with it"

make web v1.3.0 - broken; make cms v1.3.0 C good; latest v1.3.0
deploy cms v1.3.0 && [[ "$(answer cms)" == v1.3.0 ]] || fail "a changed CMS was not installed"
if deploy web; then fail "a web server that does not start was accepted"; fi
[[ "$(answer web)" == v1.1.0 ]] || fail "the previous web server is not back"
ok "a changed CMS is installed; a web server that fails goes back"
echo x >> "$T/hub/v1.3.0/kmerhosting-blog-web-x86_64-linux.tar.gz"
if KH_FORCE=1 deploy web; then fail "a changed archive was accepted"; fi
grep -q 'SHA-256 mismatch' "$T/out" && [[ "$(answer web)" == v1.1.0 ]] || fail "a changed archive changed something"
ok "a changed archive is refused"
KH_FORCE=1 deploy web v1.0.0 || fail "back to a chosen release"
[[ "$(answer web)" == v1.0.0 ]] || fail "the chosen release is not live"
ok "a release chosen by hand is installed"
echo "$passed checks passed"
