# Progress
Last updated: 2026-12-27 14:52 UTC
Current phase: 11 — Quality
Next step: 11.1 Playwright tests for lock, resume, auto-submit, and mobile viewport.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [x] 3 Admin content
- [x] 4 Exam engine
- [x] 5 Results and practice
- [x] 6 Admin reporting
- [x] 7 Visitors and system
- [x] 8 Hardening and deploy
- [x] 9 Premium UI/UX
- [x] 10 Exam lock
- [ ] 11 Quality

## Current phase tasks
### Phase 9 — Premium UI/UX
- [x] 9.1–9.8 complete

### Phase 10 — Exam lock
- [x] 10.1 Schema + settings: violations, device token, lock flags; migration 0008
- [x] 10.2 Pre-start: rules screen, audio test, confirm Start (timer deferred until confirm)
- [x] 10.3 Lock layout: full-viewport overlay, fullscreen best-effort, back/nav block, beforeunload
- [x] 10.4 Active-attempt redirect + logout disabled; one attempt + one device (httpOnly cookie)
- [x] 10.5 Tab/fullscreen violations → server log; simulation auto-submit at limit
- [x] 10.6 Resume + answer queue on reconnect; server deadline auto-submit; practice Finish
- [x] 10.7 Admin: view violations, force-end/reset attempt; settings lock on/off + limit

### Phase 11 — Quality
- [ ] 11.1 Playwright: lock, resume, auto-submit, mobile viewport
- [ ] 11.2 Visual pass 375/1440 light+dark; overflow/contrast fixes
- [ ] 11.3 Full suite lint/typecheck/test/integration/e2e/build; record results; push/deploy if ready

## Decisions
- Phases 9→10→11 sequential; commit after each numbered task.
- Design tokens stay CSS variables; primary still comes from admin appearance settings.
- Lucide-react for icons; toast via lightweight client provider.
- Exam lock device binding uses a random token in httpOnly cookie (`eps_attempt_device` = `attemptId.token`).
- Exam lock settings under exam group; frozen into attempt config at start.
- With lock on, simulation section timer starts only after rules confirm (not at attempt insert).
- One active in-progress attempt per member across modes/packages.

## Known issues
- Fullscreen API unsupported on some mobile browsers — full-viewport fixed layout is the fallback.
- Losing the device cookie mid-attempt requires admin reset (or finishing is blocked).

## Last check results (lint / typecheck / test / build)
- Phase 10: lint OK · typecheck OK · unit 49+ · build OK (2026-12-27)
- Phase 9: lint OK · typecheck OK · unit 49/49 · build OK
- Phase 8: green (4a5a636 / live deploy 0a3e2b2)
