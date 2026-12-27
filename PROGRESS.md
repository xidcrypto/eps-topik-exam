# Progress
Last updated: 2026-12-27 15:05 UTC
Current phase: 9 — Premium UI/UX
Next step: Design system — tokens, Plus Jakarta Sans + Noto Sans KR, base UI primitives (toast/skeleton/card), commit.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [x] 3 Admin content
- [x] 4 Exam engine
- [x] 5 Results and practice
- [x] 6 Admin reporting
- [x] 7 Visitors and system
- [x] 8 Hardening and deploy
- [ ] 9 Premium UI/UX
- [ ] 10 Exam lock
- [ ] 11 Quality

## Current phase tasks
### Phase 9 — Premium UI/UX
- [ ] 9.1 Design system: color/spacing/radius/shadow tokens, Plus Jakarta Sans + Noto Sans KR, light/dark, Lucide, shadcn primitives (card, skeleton, toast, dialog)
- [ ] 9.2 Landing: hero, features, how it works, packages, FAQ, footer
- [ ] 9.3 Login/register: split desktop layout, mobile card
- [ ] 9.4 Member dashboard: progress, score trend, weak categories, continue attempt, recommended packages
- [ ] 9.5 Admin shell: collapsible sidebar, stat cards polish, tables
- [ ] 9.6 Exam CBT UI: top bar, large KR text, answer cards, navigator grid, flag, prev/next, font size, image zoom, audio player, autosave indicator
- [ ] 9.7 Results: score animation, pass/fail, section breakdown, review filters
- [ ] 9.8 Global polish: skeletons, empty/error, toasts, reduced-motion; phase lint/typecheck/test/build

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

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 8: green (4a5a636 / live deploy 0a3e2b2)
