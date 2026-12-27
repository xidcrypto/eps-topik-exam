# Progress
Last updated: 2026-12-27 11:22 UTC
Current phase: 1 — Setup (complete)
Next step: Start Phase 2 — split authentication into small tasks, then implement Argon2id passwords, database sessions, register/login/logout, and role guards with tests.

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
- [x] Inspect workspace and create the phase checklist.
- [x] Scaffold Next.js, TypeScript, Tailwind, shadcn configuration, and test tooling.
- [x] Validate environment and configure MySQL, Drizzle schema, and migrations.
- [x] Implement database health endpoint and setup documentation.
- [x] Run lint, typecheck, tests, production build, and migration verification.

## Decisions
- Implement only Phase 1 in this session; subsequent feature phases remain separate.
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

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Lint and typecheck passed.
- Vitest: 8 tests passed (environment validation and health success/failure).
- Database check passed: migrated tables, utf8mb4, Hangul/emoji, and UTC round-trip.
- Playwright: 1 HTTP smoke test passed against the app and database. Mobile browser flow is not yet implemented or tested.
- Production build passed with Next.js 16.5.3/Turbopack and standalone output.
- Production server smoke passed: homepage 200 and database readiness 200. Temporary test servers were stopped afterward; MySQL remains running.
- Frozen-lockfile install, migration rerun, and git diff whitespace check passed.
