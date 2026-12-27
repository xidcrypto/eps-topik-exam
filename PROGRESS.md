# Progress
Last updated: 2026-12-27 14:50 UTC
Current phase: 8 — Hardening and deploy (complete)
Next step: None — all planned phases done. Optional: ops dry-run on a staging host.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [x] 3 Admin content
- [x] 4 Exam engine
- [x] 5 Results and practice
- [x] 6 Admin reporting
- [x] 7 Visitors and system
- [x] 8 Hardening and deploy

## Current phase tasks
### Phase 8
- [x] Fix auth E2E admin heading after overview rewrite
- [x] E2E mobile: register → start exam → answer → submit → result (+ cross-user block)
- [x] Security headers (CSP production-only; nosniff/frame/referrer always)
- [x] Deploy: systemd unit, Nginx + Caddy examples, backup script
- [x] README: full install + production + Definition of Done
- [x] lint / typecheck / unit / integration / e2e / build; commit; push

## Decisions
- GitHub: https://github.com/xidcrypto/eps-topik-exam
- CSP omitted in development (React Refresh needs eval); full CSP in production builds.
- Announcements `status` column name matches migration (not `announcement_status`).
- Backup script parses `DATABASE_URL`; never echoes passwords.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- lint: clean
- typecheck: clean
- unit: 47 passed
- integration: 10 passed
- e2e: 5 passed (auth + exam flow + health)
- build: success
