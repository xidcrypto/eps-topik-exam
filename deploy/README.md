# Production deploy notes

This directory holds example unit and reverse-proxy configs. The app is built with Next.js `output: "standalone"`.

## Layout on the server

```
/opt/eps-topik/
  app/                 # standalone output + static assets + .env + storage/
    server.js
    .env               # chmod 600; never world-readable
    storage/           # media files (backed up)
    .next/static/      # copied from build (see below)
  backups/             # optional destination for scripts/backup.sh
```

## Build and install

On a build host (or the server):

```bash
corepack enable
pnpm install --frozen-lockfile
cp .env.example .env   # edit production values; APP_URL=https://exam.example.com
pnpm db:migrate
pnpm build
```

Copy the standalone tree:

```bash
rm -rf /opt/eps-topik/app
mkdir -p /opt/eps-topik/app
cp -a .next/standalone/. /opt/eps-topik/app/
mkdir -p /opt/eps-topik/app/.next
cp -a .next/static /opt/eps-topik/app/.next/static
cp -a public /opt/eps-topik/app/public 2>/dev/null || true
cp .env /opt/eps-topik/app/.env
chmod 600 /opt/eps-topik/app/.env
mkdir -p /opt/eps-topik/app/storage
# Prefer an absolute STORAGE_DIR. A relative ./storage is resolved from the app directory,
# not from the standalone working directory Next.js switches to at startup.
```

Create a system user and enable the unit:

```bash
sudo useradd --system --home /opt/eps-topik --shell /usr/sbin/nologin eps-topik
sudo chown -R eps-topik:eps-topik /opt/eps-topik
sudo cp deploy/eps-topik.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now eps-topik
curl -fsS http://127.0.0.1:3000/api/health
```

## Reverse proxy

- **Nginx:** adapt `deploy/nginx.conf.example`
- **Caddy:** adapt `deploy/Caddyfile.example`

`APP_URL` must match the public HTTPS origin (scheme + host, no trailing slash) so Server Actions accept browser origins.

## Backups

```bash
# cron / systemd timer example (daily 02:15 UTC)
BACKUP_DIR=/opt/eps-topik/backups RETENTION_DAYS=14 \
  /opt/eps-topik/src/scripts/backup.sh
```

If you deploy only the standalone tree, keep a checkout of this repo for `scripts/backup.sh`, or copy the script next to the app. Dump MySQL and tar `storage/` off-box regularly. Test restore on a staging host.

## Security checklist

- [ ] Strong unique MySQL passwords; DB bound to localhost or private network
- [ ] `.env` mode `600`, owned by the service user
- [ ] `VISITOR_HASH_SECRET` set (≥16 random chars)
- [ ] TLS only at the proxy; app on `127.0.0.1`
- [ ] Firewall allows 80/443 only from the internet
- [ ] `pnpm admin:create` used once; no default admin password
- [ ] Registration closed until intentionally opened
- [ ] Backups verified and retained
