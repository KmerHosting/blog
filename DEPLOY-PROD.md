# Production

GitHub builds each release; the server downloads it, checks its SHA-256 and switches to it. Nothing is
compiled on the server. Every merge into `main` that changes the blog makes a release (Release Please),
and a timer on the server installs the latest one. A release that fails its health check is replaced by
the previous one.

The timer installs the **web server** only. Most releases leave the CMS as it is. A release that changes
it may change its database, so the CMS is installed by hand, and the pages of that release wait for it.

| What | Where |
| --- | --- |
| Web server | `/var/lib/blog.kmerhosting.com/web/current` -> `releases/<tag>`, `blog.kmerhosting.com-web.service`, `127.0.0.1:3000` |
| CMS | `/var/lib/blog.kmerhosting.com/cms/current` -> `releases/<tag>`, `blog.kmerhosting.com-cms.service`, `127.0.0.1:1337` |
| **Database and uploaded files** | `/var/lib/blog.kmerhosting.com/data/data.db`, `/var/lib/blog.kmerhosting.com/data/public/uploads`: never inside a release |
| Settings | `/etc/blog.kmerhosting.com/`: `web.env`, `cms.env` |
| What the units run | `deploy/systemd/web.conf` and `cms.conf`, as `zz-release.conf` in the `.service.d` folder of each unit |
| Installation | `deploy/release-deploy.sh` as `/usr/local/sbin/kh-blog-release-deploy`, settings `/etc/kmerhosting/blog-*.release.env` |
| Updates | `blog.kmerhosting.com-release-deploy.timer`, every five minutes |

The CMS refuses to start when its database or its folder of uploaded files is missing: SQLite would
otherwise create an empty blog.

## Everyday

```sh
systemctl start blog.kmerhosting.com-release-deploy                   # now, instead of waiting for the timer
journalctl -u blog.kmerhosting.com-release-deploy -n 30 --no-pager    # what it did
cat /var/lib/blog.kmerhosting.com/{cms,web}/releases/.deployed-tag    # the live version
```

**Back to an earlier release** (the timer would install the latest one again, so it is stopped):

```sh
systemctl stop blog.kmerhosting.com-release-deploy.timer
KH_FORCE=1 kh-blog-release-deploy /etc/kmerhosting/blog-web.release.env vX.Y.Z
```

**A release that changes the CMS** (the journal says so): a new version of Strapi can change the tables of
the database when it starts for the first time, so copy it first, with the CMS stopped.

```sh
systemctl stop blog.kmerhosting.com-cms
cp -p /var/lib/blog.kmerhosting.com/data/data.db /root/blog-before.db
kh-blog-release-deploy /etc/kmerhosting/blog-cms.release.env vX.Y.Z
```

Check the admin and a few pages, then remove the copy. To go back: stop the CMS, put the copy back with
its owner, and install the previous release with `KH_FORCE=1`.

## A release by hand

`scripts/package-web.sh` and `scripts/package-cms.sh` build and check the same archives on any x86_64
Linux with Node.js 24, after `npm ci` in `web/` or `cms/`. An archive on the server, with its `.sha256`
next to it, is installed by its path: `kh-blog-release-deploy <settings file> /root/<archive>.tar.gz`.

## A new server

Install the units, the two `zz-release.conf`, the settings and the script as in the table, then create
the database once: start `bin/blog-cms` with `DATABASE_MUST_EXIST=false`, stop it, and start the service.
