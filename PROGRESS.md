# Progress
Last updated: 2026-12-27 14:15 UTC
Current phase: 7 — Visitors and system (complete)
Next step: Phase 8 — hardening, E2E coverage extras, deploy (standalone, systemd, backups), README polish.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [x] 3 Admin content
- [x] 4 Exam engine
- [x] 5 Results and practice
- [x] 6 Admin reporting
- [x] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
### Phase 7 remainder
- [x] Schema + migration: page_views, daily_stats, announcements (`0007_visitors_announcements`)
- [x] Visitor hash (no raw IP), bot filter, retention purge, daily aggregates
- [x] POST /api/track + client tracker
- [x] Admin /admin/visitors (views, uniques, top pages, device/browser/referrer, online 5m)
- [x] Admin /admin/activity (audit log browser)
- [x] Admin /admin/announcements CRUD (schedule/hide)
- [x] Privacy page tracking note; nav; tests; lint/typecheck/build; commit; push

## Decisions
- GitHub: https://github.com/xidcrypto/eps-topik-exam
- Visitor hash = SHA-256(secret + dailyKey + ip + ua); raw IP never stored.
- VISITOR_HASH_SECRET optional in env (dev fallback from APP_URL); documented in `.env.example`.
- Announcements table is primary banner source; settings `announcementsMarkdown` remains optional blurb.
- Retention purge opportunistic on track (15 min throttle) + admin button.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- lint: clean (warnings fixed)
- typecheck: clean
- unit: 47 passed
- build: success (visitors, activity, announcements, /api/track present)
