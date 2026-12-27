# EPS-TOPIK Practice

An independent EPS-TOPIK practice website for Indonesian workers. UI text is Indonesian; question content is Korean. This is not an official HRD Korea website.

## Current scope

Phases 1–5 provide the application shell, authentication, admin content, sample packages, responsive UI/SEO, the **simulation exam engine**, **practice mode** (package or category, lock + instant explanation), **history**, and **weakest-category** insights. Admin reporting is Phase 6. See `PROGRESS.md` for verified status and the next task.

## Requirements

- Node.js 24 LTS
- Corepack and pnpm 12.31.0 (pinned in `package.json`)
- Docker Engine with Docker Compose v2
- Port 3306 available locally
- Network access during installation and builds (`next/font` downloads Noto Sans KR at build time)
- Playwright Chromium for browser E2E (`pnpm exec playwright install chromium`)

## Fresh local installation

From the project directory:

```bash
corepack enable
corepack prepare pnpm@12.31.0 --activate
pnpm install --frozen-lockfile
cp .env.example .env
chmod 600 .env
```

Edit `.env`. Replace both password placeholders with separate strong passwords. Use the same application password in `MYSQL_PASSWORD` and `DATABASE_URL`; URL-encode it inside the URL if it contains special characters. Generating hex passwords avoids URL escaping. Never commit `.env`.

```bash
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed
pnpm db:check
pnpm registration:open
pnpm dev
```

Open <http://localhost:3000>. Development and production commands bind to localhost by default. The database is also bound to localhost and persists in the `mysql_data` Docker volume. `docker compose stop` stops it without deleting data. Changing environment passwords does not change existing database accounts in an initialized volume.

`db:seed` inserts missing initial settings without overwriting existing values, seeds one full **sample** package (20 reading + 20 listening, draft overall because listening audio is placeholder), and a **published reading-only simulation package** so members can start timed exams. Listening items stay draft until real audio is uploaded. It does not create an administrator. Registration starts closed until you run `pnpm registration:open`. Site settings are editable later at `/admin/settings` without redeploy.

## Create an administrator

There is no default admin password. Create the first administrator after migrations:

```bash
ADMIN_PASSWORD='choose-a-long-passphrase' pnpm admin:create --email admin@example.com --name "Admin Site"
```

Or pipe the password so it never appears in shell history:

```bash
printf '%s' 'choose-a-long-passphrase' | pnpm admin:create --email admin@example.com --name "Admin Site"
```

Passwords must be 12–128 characters. The script refuses to overwrite an existing email and never prints the password. Sign in at `/login` (one login for admin and member). Public registration creates **members** only; members opening `/admin` receive HTTP 403.

## Registration control

```bash
pnpm registration:open
pnpm registration:close
```

Closed registration hides the form and is also enforced in the register Server Action. Opening registration does not create accounts by itself.

## Student simulation, practice, and history

Published packages appear on `/dashboard`.

**Simulasi** (timed CBT-like):

- Server owns section deadlines; the browser timer is display-only.
- Answers autosave; “ragu” flags are supported; late writes past the deadline (+5 s tolerance) are rejected.
- Answer keys and explanations are never sent while the attempt is in progress.
- Submit is idempotent; results open at `/results/[attemptId]` with review at `/results/[attemptId]/review`.

**Latihan** (`/practice`):

- Start by category or by package without timers.
- Choosing an answer locks that question and returns explanation + correctness only for that item.
- Unanswered items still hide keys until locked or the session is submitted.

**Riwayat** (`/history`):

- Finished attempts with filters and pagination.
- Weakest categories across recent finished sessions (also summarized on the dashboard and per-result page).

Students can only open their own attempts. Audio plays are counted on the server (max 3 per question).

## Admin content

After signing in as an administrator, open `/admin`:

| Area | Path | Notes |
| --- | --- | --- |
| Overview | `/admin` | Live counts from the database |
| Categories | `/admin/categories` | Reading / listening groups |
| Questions | `/admin/questions` | Draft/published CRUD, filters, pagination |
| CSV import | `/admin/questions/import` | Preview with per-row errors; imports as draft |
| Packages | `/admin/packages` | Section order, durations, points, passing score in package config |
| Media | `/admin/media` | Image/audio upload with magic-byte MIME checks |

Media files live under `STORAGE_DIR` (outside `public/`) and are served only through authenticated `/api/media/[id]` with HTTP Range support.

CSV columns: `section,category,prompt,option1,option2,option3,option4,correct` plus optional `passage,explanation`.

## Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | MySQL connection URL, required by app and database scripts |
| `APP_URL` | HTTP(S) origin for the application, metadata base URL, and trusted Server Action origin checks |
| `STORAGE_DIR` | Private media directory, defaults to `./storage` |
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` | Local Compose database setup |
| `MYSQL_ROOT_PASSWORD` | Local MySQL administrative password |
| `ADMIN_PASSWORD` | One-shot password for `pnpm admin:create` only; never commit it |

Next.js loads `.env` automatically. Database scripts load the same file. Startup validates application variables with Zod; errors report field names without credential values. Storage belongs outside `public/` and is gitignored.

Set `APP_URL` to the exact origin users open in the browser (scheme, host, and port). Auth Server Actions reject requests whose `Origin` does not match.

## Authentication

- Students register and sign in with email and password.
- Passwords are hashed with Argon2id. Session cookies are `httpOnly`, `SameSite=Lax`, path `/`, and `Secure` in production or when `APP_URL` is HTTPS.
- Session tokens are random; only SHA-256 hashes are stored. Sessions last 7 days, rotate on login, and are revoked on logout.
- Every protected page reloads the current user from the database and rechecks active status and role.
- Login and registration are rate limited in MySQL. No client-provided IP headers are trusted or stored for this feature.
- Public UI text is Indonesian. See `/privacy` for the current privacy notice.

## UI, motion, and SEO

- Mobile-first layout with sticky header, admin drawer under large breakpoints, and touch targets ≥ 44 px.
- System light/dark theme and Noto Sans KR.
- CSS motion utilities respect `prefers-reduced-motion`.
- SEO: title template, Open Graph/Twitter metadata, generated OG image, `sitemap.xml`, `robots.txt`, and WebSite JSON-LD on the root layout.

## Database workflow

Schema definitions live in `src/server/db/schema.ts`. Content tables include `categories`, `media`, `questions`, `options`, `packages`, `package_questions`, and `audit_logs`.

```bash
# After changing the schema:
pnpm db:generate
# Review and commit the generated SQL and metadata, then apply:
pnpm db:migrate
```

Use migrations only, never `drizzle-kit push` or edits to previously applied migrations. MySQL DDL is not transactional: investigate failures before retrying. Drizzle does not express table collations, so new tables must inherit the configured utf8mb4 database default or have an accompanying custom collation migration. Database and application dates use UTC.

Package section order, durations, points per question, and passing score live in package JSON config — never hardcode exam rules in feature code.

`pnpm db:check` verifies tables/collations and round-trips Korean text, emoji, and a UTC timestamp inside a rolled-back transaction. It creates no permanent test users.

## Tests

Unit tests use the main app environment only through mocked boundaries. Integration and Playwright tests use a separate MySQL database so they never modify real member accounts.

```bash
# Once per machine/database volume:
docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -u root -e "CREATE DATABASE IF NOT EXISTS eps_topik_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci; GRANT ALL PRIVILEGES ON eps_topik_test.* TO '\''eps_topik'\''@'\''%'\'';"'

# Create ignored .env.test from your development credentials, pointing at eps_topik_test:
# DATABASE_URL=mysql://eps_topik:...@127.0.0.1:3306/eps_topik_test
# APP_URL=http://127.0.0.1:3100
# STORAGE_DIR=./storage
chmod 600 .env.test
node --env-file=.env.test node_modules/drizzle-kit/bin.cjs migrate
pnpm exec playwright install chromium
```

`.env.test` is gitignored. The database name must end with `_test`.

## Verification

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

- `pnpm test` covers environment validation, password/session primitives, content validation/CSV, scoring/integrity helpers, action boundaries, and guards.
- `pnpm test:integration` exercises real MySQL auth and exam engine flows against `eps_topik_test` (no key leak, late answer rejection, idempotent submit).
- `pnpm test:e2e` starts the app on port 3100 with `APP_URL=http://127.0.0.1:3100` from `.env.test` and runs mobile-viewport browser checks.
- `GET /api/health` queries a migrated table and returns uncached `200` with `{"status":"ok","database":"ok"}` or `503` with `{"status":"unavailable","database":"unavailable"}`. It exposes no database credentials or error details.

Production build uses standalone output. `pnpm start` runs the built app locally; service/proxy setup and backups are part of Phase 8.
