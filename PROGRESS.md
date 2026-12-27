# Progress
Last updated: 2026-12-27 14:40 UTC
Current phase: 8 — Hardening and deploy (complete + live)
Next step: None — all planned phases done. Live at https://exam.sure-wave.boxd.sh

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
- [x] Live deploy on boxd: exam.sure-wave.boxd.sh → port 3000 (systemd eps-topik)

## Decisions
- GitHub: https://github.com/xidcrypto/eps-topik-exam
- Live URL: https://exam.sure-wave.boxd.sh (boxd named proxy → 0.0.0.0:3000)
- APP_URL=https://exam.sure-wave.boxd.sh
- systemd unit: /etc/systemd/system/eps-topik.service (from deploy/eps-topik-boxd.service)
- Admin credentials stored only in .admin-credentials (gitignored, mode 600)
- CSP omitted in development; full CSP in production builds.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- lint / typecheck / unit / integration / e2e / build: green (phase 8 commit 4a5a636)
- live: /api/health 200, home/login/register 200, static CSS 200, security headers present
