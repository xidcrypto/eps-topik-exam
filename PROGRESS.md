# Progress
Last updated: 2026-12-27 13:45 UTC
Current phase: 5 — Results and practice (complete)
Next step: Start Phase 6 — admin overview, recap, exam results, students, analysis, export.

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
- [x] Practice mode: package + by-category start; no timers; lock answer and reveal explanation only for locked items.
- [x] Exam UI practice feedback + dashboard/practice entry points.
- [x] Attempt history page (pagination, filters) and enhanced results with per-attempt category breakdown.
- [x] Weakest categories summary from finished attempts.
- [x] Tests + lint/typecheck/build; mark Phase 5 done.

## Decisions
- Phase 4 complete. Phase 5 adds practice mode, history, and weakest-category insights.
- Practice never uses section deadlines; keys/explanations only for locked (answered) questions while in progress.
- Category practice can start without a package (`package_id` nullable; `source_category_id` set).
- History lists only the signed-in student’s attempts; scores come from stored server results.
- Migration `0005` makes `attempts.package_id` nullable and adds `source_category_id`.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 5 final: lint and typecheck passed.
- Vitest unit: 35 tests passed (category stats + practice reveal helpers).
- Vitest integration: 10 real-MySQL tests passed (includes practice lock/reveal + history/weakest).
- Database check passed.
- Playwright: 4 tests passed at 375px.
- Production build passed (`/practice`, `/history` routes included).
