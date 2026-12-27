# EPS-TOPIK Practice

Independent EPS-TOPIK practice and exam simulation for Indonesian workers. **UI is Indonesian**; **question content is Korean**. This is **not** an official HRD Korea website (stated in the footer).

## Features (complete)

| Area | What |
| --- | --- |
| Auth | Single `/login` for admin + member; register creates members only; Argon2id; DB sessions |
| Member | Simulation (timed CBT), practice, autosave, resume, results, history, weakest categories |
| Admin content | Questions, packages, categories, media, CSV import |
| Admin reporting | Overview, recap, results/ranking, members, question analysis, formula-safe CSV/Excel export |
| System | Full settings panel (no redeploy), visitors (hashed, no raw IP), announcements, activity log |
| Integrity | Server timers, no key leak mid-attempt, late answers rejected, own-attempts only |

See `PROGRESS.md` for phase status.

## Requirements

- Node.js 24 LTS
- Corepack + pnpm `12.31.0` (pinned in `package.json`)
- Docker Engine + Compose v2
- Port 3306 free locally
- Network at install/build time (`next/font` downloads Noto Sans KR once)
- Playwright Chromium for E2E (`pnpm exec playwright install chromium`)

## Fresh local installation

```bash
corepack enable
corepack prepare pnpm@12.31.0 --activate
pnpm install --frozen-lockfile
cp .env.example .env
chmod 600 .env
```

Edit `.env`. Replace password placeholders with strong values. Use the **same** app password in `MYSQL_PASSWORD` and `DATABASE_URL` (URL-encode special characters). Prefer hex passwords to avoid escaping. Never commit `.env`.

Optional but recommended for production-like visitor hashing:

```bash
# ≥16 random characters
VISITOR_HASH_SECRET="$(openssl rand -hex 32)"
```

```bash
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed
pnpm db:check
pnpm registration:open
pnpm dev
```

Open <http://localhost:3000>. Dev/prod Node binds to localhost by default. MySQL is bound to `127.0.0.1` and persists in the `mysql_data` volume.

`db:seed` ensures settings, one full sample package (listening stays draft without real audio), and a **published reading-only simulation package** for timed exams. It does **not** create an admin. Registration starts closed until `pnpm registration:open`. Site settings are editable later at `/admin/settings` without redeploy.

## Create an administrator

No default password. After migrate:

```bash
ADMIN_PASSWORD='choose-a-long-passphrase' pnpm admin:create --email admin@example.com --name "Admin Site"
```

Or pipe so it never sits in shell history:

```bash
printf '%s' 'choose-a-long-passphrase' | pnpm admin:create --email admin@example.com --name "Admin Site"
```

Passwords are 12–128 characters. Sign in at `/login` (one form for all roles). Public registration creates **members** only. Members opening `/admin` get **HTTP 403**.

## Registration control

```bash
pnpm registration:open
pnpm registration:close
```

## Member flows

**Simulasi** (dashboard → Mulai simulasi):

- Server owns section deadlines; browser timer is display-only.
- Autosave + “ragu”; late writes past deadline (+5 s) are rejected.
- Keys/explanations never sent while the attempt is in progress.
- Submit is idempotent → `/results/[attemptId]` (+ review).

**Latihan** (`/practice`): lock + explanation per answered question (per settings).

**Riwayat** (`/history`): finished attempts and weakest categories.

Members can only open **their own** attempts. Audio plays are counted on the server.

## Admin map

| Path | Purpose |
| --- | --- |
| `/admin` | Live overview + trends |
| `/admin/recap` | Daily/package/mode recap + export |
| `/admin/results` | Filters, ranking, answer detail + export |
| `/admin/members` | Search, deactivate, reset password, revoke sessions |
| `/admin/analysis` | Correct rate, option mix, difficulty |
| `/admin/visitors` | Page views, uniques, devices, online 5m (hashed visitors) |
| `/admin/announcements` | Schedule / publish / hide banners |
| `/admin/activity` | Audit log |
| `/admin/questions` … `/admin/media` | Content CRUD + CSV import |
| `/admin/settings` | Global settings (8 tabs), apply without redeploy |

Media lives under `STORAGE_DIR` (outside `public/`) and is served only via authenticated `/api/media/[id]` with Range support.

## Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | MySQL URL (required) |
| `APP_URL` | Public origin (metadata + trusted Server Action origin) |
| `STORAGE_DIR` | Private media dir (default `./storage`) |
| `VISITOR_HASH_SECRET` | Optional ≥16 chars; hashes visitors (no raw IP stored) |
| `MYSQL_*` | Local Compose DB bootstrap |
| `ADMIN_PASSWORD` | One-shot for `admin:create` only |

Set `APP_URL` to the exact origin users open (scheme, host, port). Auth actions reject mismatched `Origin`.

## Authentication & security

- Argon2id passwords; `httpOnly` `SameSite=Lax` session cookies (`Secure` when HTTPS / production).
- Session token is random; only SHA-256 hash is stored.
- Role rechecked from the DB on every admin boundary (`forbidden()` → 403).
- Login/register rate limits (values from settings).
- Uploads: magic-byte MIME, size limit, UUID filenames.
- Question/CMS text rendered as plain text (no free-form HTML).
- CSV/Excel export prefixes formula-like cells (`=`, `+`, `-`, `@`).
- Security headers via `next.config.ts` (CSP, frame deny, nosniff, …).
- Visitor analytics: daily-rotated hash, bot filter, retention purge; explained on `/privacy`.

## Database workflow

Schema: `src/server/db/schema.ts`. Apply only via migrations:

```bash
pnpm db:generate   # after schema edits
pnpm db:migrate
```

Never `drizzle-kit push` or rewrite applied migrations. Dates are stored UTC; UI uses the site timezone setting (default `Asia/Jakarta`).

## Tests

Unit tests stay off the live member DB. Integration + Playwright use `eps_topik_test`.

```bash
# Once per machine/volume — create test database:
docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -u root -e "CREATE DATABASE IF NOT EXISTS eps_topik_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci; GRANT ALL PRIVILEGES ON eps_topik_test.* TO '\''eps_topik'\''@'\''%'\'';"'

# .env.test (gitignored), DATABASE_URL must end with _test:
# DATABASE_URL=mysql://eps_topik:...@127.0.0.1:3306/eps_topik_test
# APP_URL=http://127.0.0.1:3100
# STORAGE_DIR=./storage
chmod 600 .env.test
DATABASE_URL='…eps_topik_test' pnpm db:migrate
pnpm exec playwright install chromium
```

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm db:check
pnpm test:e2e
pnpm build
pnpm start
```

Coverage includes:

- No answer-key leak mid-attempt; late answers rejected; cross-user attempt access denied (integration).
- Single login role redirects; member `/admin` → 403 (unit + E2E).
- Settings defaults/validation (unit).
- Mobile viewport E2E: register → simulation → submit → result; health.

## Production deploy

Build uses `output: "standalone"`. Full steps, systemd unit, Nginx/Caddy examples, and backup script:

- [`deploy/README.md`](deploy/README.md)
- [`deploy/eps-topik.service`](deploy/eps-topik.service)
- [`deploy/nginx.conf.example`](deploy/nginx.conf.example)
- [`deploy/Caddyfile.example`](deploy/Caddyfile.example)
- [`scripts/backup.sh`](scripts/backup.sh) — MySQL dump + `storage/` tarball with retention

Minimal outline:

```bash
pnpm build
# copy .next/standalone + .next/static + .env + storage/ to the server
# enable systemd unit; put Nginx/Caddy in front with TLS
# APP_URL=https://your-domain
# schedule scripts/backup.sh daily; store copies off-box
```

## Definition of Done

- [x] Register → exam → submit → result E2E on a mobile viewport
- [x] Tests prove keys do not leak, late answers are rejected, users cannot open others’ attempts
- [x] Tests prove single login redirects, member blocked from `/admin` with 403, settings validation
- [x] Fresh install works by following this README alone
- [x] Standalone build + deploy/backup documentation

## License / content

Write original questions. Do not copy official EPS-TOPIK materials without permission. Sample seed content is labeled as sample and is not official.
