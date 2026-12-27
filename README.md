# EPS-TOPIK Practice

An independent EPS-TOPIK practice website for Indonesian workers. UI text is Indonesian; future questions are Korean. This is not an official HRD Korea website.

## Current scope

Phase 1 provides the Next.js application shell, system light/dark theme, Noto Sans KR, validated environment, MySQL database, versioned migrations, and readiness endpoint. Authentication, exam content, and dashboards are later phases. See `PROGRESS.md` for verified status and the next task.

## Requirements

- Node.js 24 LTS
- Corepack and pnpm 12.31.0 (pinned in `package.json`)
- Docker Engine with Docker Compose v2
- Port 3306 available locally
- Network access during installation and builds (`next/font` downloads Noto Sans KR at build time)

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
pnpm dev
```

Open <http://localhost:3000>. Development and production commands bind to localhost by default. The database is also bound to localhost and persists in the `mysql_data` Docker volume. `docker compose stop` stops it without deleting data. Changing environment passwords does not change existing database accounts in an initialized volume.

`db:seed` inserts missing initial settings without overwriting existing values. It does not create an administrator. The sample question package will be added in Phase 3.

## Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | MySQL connection URL, required by app and database scripts |
| `APP_URL` | HTTP(S) origin for the application |
| `STORAGE_DIR` | Private media directory, defaults to `./storage` |
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` | Local Compose database setup |
| `MYSQL_ROOT_PASSWORD` | Local MySQL administrative password |

Next.js loads `.env` automatically. Database scripts load the same file. Startup validates application variables with Zod; errors report field names without credential values. Storage belongs outside `public/` and is gitignored.

## Database workflow

Schema definitions live in `src/server/db/schema.ts`. The initial tables are `users`, `sessions`, and `settings`; additional tables will arrive in the feature phases that use them.

```bash
# After changing the schema:
pnpm db:generate
# Review and commit the generated SQL and metadata, then apply:
pnpm db:migrate
```

Use migrations only, never `drizzle-kit push` or edits to previously applied migrations. MySQL DDL is not transactional: investigate failures before retrying. Drizzle does not express table collations, so new tables must inherit the configured utf8mb4 database default or have an accompanying custom collation migration. The existing tables have an explicit utf8mb4 migration. Database and application dates use UTC.

`pnpm db:check` verifies tables/collations and round-trips Korean text, emoji, and a UTC timestamp inside a rolled-back transaction. It creates no permanent test users.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm db:check
pnpm test:e2e
pnpm build
pnpm start
```

The Phase 1 Playwright smoke test uses HTTP requests and starts a dev server on port 3100; browser binaries are not needed yet. The configuration sets a 375px viewport for future browser flows. `pnpm test` tests environment validation and health responses, including sanitized database failures.

`GET /api/health` queries a migrated table and returns uncached `200` with `{"status":"ok","database":"ok"}` or `503` with `{"status":"unavailable","database":"unavailable"}`. It exposes no database credentials or error details.

Production build uses standalone output. `pnpm start` runs the built app locally; service/proxy setup and backups are part of Phase 8.
