# Progress
Last updated: 2026-12-27 14:10 UTC
Current phase: 6 — Admin reporting (complete)
Next step: Phase 7 remainder — visitors tracking UI + activity log browser.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [x] 3 Admin content
- [x] 4 Exam engine
- [x] 5 Results and practice
- [x] 6 Admin reporting
- [ ] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
### Phase 6
- [x] Timezone helpers + formula-safe CSV/XLSX export utilities
- [x] Admin reporting service (overview, recap, attempts, members, analysis)
- [x] Overview dashboard with live DB stats + trends
- [x] Recap page with date range filters + export
- [x] Exam results list/detail/ranking + export
- [x] Members search, detail, deactivate, reset password, revoke sessions
- [x] Question analysis (correct rate, option distribution, difficulty)
- [x] Nav + lint/typecheck/test/build; commit; push

### Phase 7 remainder (next)
- [ ] Visitors tracking UI + activity log browser
- [ ] Announcements admin UI (settings content already has announcements text)

## Decisions
- GitHub remote: https://github.com/xidcrypto/eps-topik-exam (public).
- Day boundaries use site timezone from settings (default Asia/Jakarta).
- Export escapes formula injection (`=`, `+`, `-`, `@` prefixes); Excel via SpreadsheetML `.xls`.
- Overview “active members” = distinct members with non-expired sessions created in last 7 days.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- lint: clean
- typecheck: clean
- unit: 43 passed
- build: success (admin routes + /api/export present)
