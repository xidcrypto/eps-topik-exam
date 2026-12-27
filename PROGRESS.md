# Progress
Last updated: 2026-12-27 14:20 UTC
Current phase: 7 — Visitors and system (settings first); Phase 2 extras in progress
Next step: Rename role student→member (migration + code); implement typed settings service and /admin/settings; wire global reads; tests; verify; commit.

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
### Phase 2 extras (finished phase — do now)
- [ ] Single login docs already match `/login`; ensure no admin-only login route.
- [ ] Rename role `student` → `member` (schema + migration + all code/tests/UI).
- [ ] Member hitting `/admin` gets 403; login redirects by DB role; generic login error; rate limit.
- [ ] Tests for role redirects and blocked member access.

### Phase 7 — Settings (this slice)
- [ ] Typed settings Zod schema + defaults + cached settings service (invalidate on save).
- [ ] Admin `/admin/settings` tabs: general, appearance, SEO, exam, accounts, content, maintenance, visitors.
- [ ] Audit log on every change; reset-per-tab with confirmation; no secrets in panel.
- [ ] Apply settings globally (layout, SEO, footer, registration, session, rate limit, exam defaults, maintenance gate).
- [ ] Content pages privacy/terms/FAQ from settings; announcements hook.
- [ ] Tests + lint/typecheck/test/build; commit.

### Phase 6 (later)
- [ ] Admin overview, recap, exam results, members, analysis, export.

### Phase 7 remainder (later)
- [ ] Visitors tracking UI + activity log browser (settings enables tracking).

## Decisions
- Phases 1–5 complete. Implementing Phase 2 role rename + Phase 7 settings before Phase 6 reporting, per new AGENTS requirements.
- Role enum is `member` | `admin`. Public register always creates `member`.
- Settings stored as JSON groups in `settings` table keys (`general`, `appearance`, …); legacy `registration_open` / `site_name` migrated into groups.
- Exam defaults from settings seed new packages and audio limits; frozen attempt snapshots keep old values.
- Maintenance mode blocks non-admin pages; `/login` and `/admin` remain reachable for admins.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 5 final: all green (see prior checkpoint).
