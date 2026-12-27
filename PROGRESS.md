# Progress
Last updated: 2026-12-27 14:10 UTC
Current phase: 5 — Results and practice
Next step: Implement practice mode (lock+reveal), history, weakest categories, then verify and commit.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [x] 3 Admin content
- [x] 4 Exam engine
- [ ] 5 Results and practice
- [ ] 6 Admin reporting
- [ ] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
- [ ] Practice mode: package + by-category start; no timers; lock answer and reveal explanation only for locked items.
- [ ] Exam UI practice feedback + dashboard/practice entry points.
- [ ] Attempt history page (pagination, filters) and enhanced results with per-attempt category breakdown.
- [ ] Weakest categories summary from finished attempts.
- [ ] Tests + lint/typecheck/build; mark Phase 5 done.

## Decisions
- Phase 4 complete. Phase 5 adds practice mode, history, and weakest-category insights.
- Practice never uses section deadlines; keys/explanations only for locked (answered) questions while in progress.
- Category practice can start without a package (`package_id` nullable; `source_category_id` set).
- History lists only the signed-in student’s attempts; scores come from stored server results.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 4 final: all green (see previous checkpoint).
