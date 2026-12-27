# Progress
Last updated: 2026-12-27 13:10 UTC
Current phase: 2 — Auth and roles (complete)
Next step: Start Phase 3 — split admin content tasks, then implement categories, media, questions, packages, CSV import, and the sample seed package.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [ ] 3 Admin content
- [ ] 4 Exam engine
- [ ] 5 Results and practice
- [ ] 6 Admin reporting
- [ ] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
- [x] Implement authentication validation, Argon2id, database sessions, and durable rate limiting.
- [x] Add register/login/logout Server Actions, Indonesian forms, and student/admin guards.
- [x] Add administrator creation and registration-control CLI commands; update documentation.
- [x] Verify mobile auth flows, access control, lint, typecheck, tests, migrations, and production build.

## Decisions
- Phase 1 is complete. This session implements Phase 2 only.
- Use Docker Compose for a local MySQL 8.4 database, bound to localhost.
- Checked registry versions and official Next.js, Drizzle, shadcn, Tailwind, Vitest, Playwright, and Zod documentation. Pinned Next.js 16.5.3, React 19.3.1, pnpm 12.31.0 and stable dependencies in the lockfile.
- Use TypeScript 5.9.3 and ESLint 9.39.5 for compatibility with Next.js lint tooling; latest TypeScript 7 is outside its supported peer range.
- shadcn aliases and theme foundations are configured; add components as features need them.
- Dark mode follows the system preference initially.
- Initial schema includes users, sessions, and settings; feature-specific tables will be introduced through migrations in their owning phases.
- MySQL 8.4.13 is running locally with UTC and utf8mb4; a custom migration also explicitly sets table collations for externally provisioned databases.
- Local .env uses generated passwords, mode 0600, and is ignored by git. No default administrator is created.
- Phase 1 seed inserts missing site settings only. Registration starts closed; sample questions belong to Phase 3.
- Next.js automatically appended its version-specific agent guidance to AGENTS.md during verification; retained and committed it.
- Phase 2: Argon2id uses 64 MiB memory, 3 iterations, and parallelism 1. Passwords are 12–128 characters; email is normalized, passwords are not trimmed.
- Sessions expire after 7 days, store only SHA-256 token hashes, rotate on login, and recheck active status/current role on every lookup.
- Durable MySQL rate limits: 10 login attempts or 3 registrations per email per 15 minutes; shared 100 attempts/minute budget bounds hashing work across rotating emails. No IP headers are trusted or stored.
- Integration/browser tests use a separate eps_topik_test database via ignored .env.test; fixture users are removed afterward.
- Auth actions enforce the configured APP_URL origin, accept only validated credentials, and use server-selected redirects. Production cookies are always Secure/httpOnly/SameSite=Lax.
- Guards are at protected page/data entry points, not only layouts or proxy. No proxy is needed for Phase 2.
- Administrators are created only with `pnpm admin:create` using `ADMIN_PASSWORD` or stdin. Public registration always creates students.
- Registration open/close is controlled with `pnpm registration:open` and `pnpm registration:close`; the setting is enforced in the service layer.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 2 final: lint and typecheck passed.
- Vitest unit: 21 tests passed.
- Vitest integration: 6 real-MySQL auth tests passed.
- Database check passed: migrated tables, utf8mb4, Hangul/emoji, UTC round-trip.
- Playwright: 4 tests passed at 375px (registration, login/logout, replay rejection, expiry, admin denial/access, role changes, deactivation, closed registration, rate limits, HTTP readiness).
- Production build passed with Next.js 16.5.3/Turbopack and standalone output. Routes: `/`, `/login`, `/register`, `/privacy`, `/dashboard`, `/admin`, `/api/health`.
- CLI verified: `registration:open`, `registration:close`, `admin:create` success path, and short-password rejection without leaking credentials.
- Temporary verification admin removed from the development database afterward.
