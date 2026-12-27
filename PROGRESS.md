# Progress
Last updated: 2026-12-27 14:00 UTC
Current phase: 7 — Visitors and system (settings slice done); ready for Phase 6 reporting
Next step: Start Phase 6 admin reporting (overview, recap, exam results, members, analysis, export).

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [x] 3 Admin content
- [x] 4 Exam engine
- [x] 5 Results and practice
- [ ] 6 Admin reporting
- [ ] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
### Phase 2 extras (finished phase — done now)
- [x] Single login docs already match `/login`; ensure no admin-only login route.
- [x] Rename role `student` → `member` (schema + migration + all code/tests/UI).
- [x] Member hitting `/admin` gets 403; login redirects by DB role; generic login error; rate limit.
- [x] Tests for role redirects and blocked member access.

### Phase 7 — Settings (this slice — done)
- [x] Typed settings Zod schema + defaults + cached settings service (invalidate on save).
- [x] Admin `/admin/settings` tabs: general, appearance, SEO, exam, accounts, content, maintenance, visitors.
- [x] Audit log on every change; reset-per-tab with confirmation; no secrets in panel.
- [x] Apply settings globally (layout, SEO, footer, registration, session, rate limit, exam defaults, maintenance gate).
- [x] Content pages privacy/terms/FAQ from settings; announcements hook.
- [x] Tests + lint/typecheck/test/build; commit.

### Phase 6 (next)
- [ ] Admin overview, recap, exam results, members, analysis, export.

### Phase 7 remainder (later)
- [ ] Visitors tracking UI + activity log browser (settings enables tracking).

## Decisions
- Phases 1–5 complete. Phase 2 role rename + Phase 7 settings implemented before Phase 6 reporting.
- Role enum is `member` | `admin`. Public register always creates `member`. `requireAdmin` uses Next `forbidden()` (403).
- Settings stored as JSON groups in `settings` table keys (`general`, `appearance`, …); legacy `registration_open` / `site_name` still merged/synced.
- Exam defaults from settings seed new packages and freeze into attempt config (`maxAudioPlays`, shuffle, `explainWhen`) so later edits do not change live attempts.
- Maintenance mode blocks non-admin pages; `/login` and `/admin` remain reachable for admins.
- Attempt client payload uses `explainWhen` (not `explanationMode`) so mid-attempt JSON never contains the substring `explanation`.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- lint: clean
- typecheck: clean
- unit: 38 passed
- integration: 10 passed
- e2e: 4 passed
- build: success (Next.js 16.5.3)
