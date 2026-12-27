# Progress
Last updated: 2026-12-27 14:45 UTC
Current phase: 10 — Exam lock
Next step: 10.1 Schema + settings: violations, device token, lock flags; migration.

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
- [ ] 10 Exam lock
- [ ] 11 Quality

## Current phase tasks
### Phase 9 — Premium UI/UX
- [x] 9.1 Design system: color/spacing/radius/shadow tokens, Plus Jakarta Sans + Noto Sans KR, light/dark, Lucide, shadcn primitives (card, skeleton, toast, dialog)
- [x] 9.2 Landing: hero, features, how it works, packages, FAQ, footer
- [x] 9.3 Login/register: split desktop layout, mobile card
- [x] 9.4 Member dashboard: progress, score trend, weak categories, continue attempt, recommended packages
- [x] 9.5 Admin shell: collapsible sidebar, stat cards polish, tables
- [x] 9.6 Exam CBT UI: top bar, large KR text, answer cards, navigator grid, flag, prev/next, font size, image zoom, audio player, autosave indicator
- [x] 9.7 Results: score animation, pass/fail, section breakdown, review filters
- [x] 9.8 Global polish: skeletons, empty/error, toasts, reduced-motion; phase lint/typecheck/test/build

### Phase 10 — Exam lock (after 9)
- [ ] 10.1 Schema + settings: violations, device token, lock flags; migration
- [ ] 10.2 Pre-start: rules screen, audio test, confirm Start
- [ ] 10.3 Lock layout: no chrome, fullscreen/full-viewport, back/nav block, beforeunload
- [ ] 10.4 Active-attempt redirect + logout disabled; one attempt + one device
- [ ] 10.5 Tab/fullscreen violations → server log; simulation auto-submit at limit
- [ ] 10.6 Resume + answer queue; server deadline auto-submit; practice Finish button
- [ ] 10.7 Admin: view violations, force-end/reset attempt; settings lock on/off + limit

### Phase 11 — Quality (after 10)
- [ ] 11.1 Playwright: lock, resume, auto-submit, mobile viewport
- [ ] 11.2 Visual pass 375/1440 light+dark; overflow/contrast fixes
- [ ] 11.3 Full suite lint/typecheck/test/integration/e2e/build; record results

## Decisions
- Phases 9→10→11 sequential; commit after each numbered task.
- Design tokens stay CSS variables; primary still comes from admin appearance settings.
- Lucide-react for icons; toast via lightweight client provider (no extra heavy deps unless needed).
- Exam lock device binding uses a random token in httpOnly cookie scoped to attempt id.
- Exam lock settings live under exam group: lockSimulation, lockPractice, violationLimit; frozen into attempt config snapshot at start.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 9: lint OK · typecheck OK · unit 49/49 · build OK (2026-12-27)
- Phase 8: green (4a5a636 / live deploy 0a3e2b2)
