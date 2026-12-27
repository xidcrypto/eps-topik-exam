# Progress
Last updated: 2026-12-27 11:22 UTC
Current phase: 2 — Auth and roles
Next step: Implement cookie adapters, Server Actions, Indonesian auth forms, and student/admin pages; test guarded entry points and mobile browser flows.

## Phases
- [x] 1 Setup
- [ ] 2 Auth and roles
- [ ] 3 Admin content
- [ ] 4 Exam engine
- [ ] 5 Results and practice
- [ ] 6 Admin reporting
- [ ] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
- [x] Implement authentication validation, Argon2id, database sessions, and durable rate limiting.
- [ ] Add register/login/logout Server Actions, Indonesian forms, and student/admin guards.
- [ ] Add administrator creation and registration-control CLI commands; update documentation.
- [ ] Verify mobile auth flows, access control, lint, typecheck, tests, migrations, and production build.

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

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 2 authentication services: lint/typecheck passed, 12 unit tests and 6 real-MySQL integration tests passed. New rate-limit migration applied to development and isolated test databases. UI/build checks pending.
- Lint and typecheck passed.
- Vitest: 8 tests passed (environment validation and health success/failure).
- Database check passed: migrated tables, utf8mb4, Hangul/emoji, and UTC round-trip.
- Playwright: 1 HTTP smoke test passed against the app and database. Mobile browser flow is not yet implemented or tested.
- Production build passed with Next.js 16.5.3/Turbopack and standalone output.
- Production server smoke passed: homepage 200 and database readiness 200. Temporary test servers were stopped afterward; MySQL remains running.
- Frozen-lockfile install, migration rerun, and git diff whitespace check passed.
