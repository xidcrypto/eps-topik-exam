# Progress
Last updated: 2026-12-27 13:30 UTC
Current phase: 4 — Exam engine (complete)
Next step: Start Phase 5 — split results/history/practice-mode tasks, then implement.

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
- [x] Attempts schema + migration (`attempts`, `attempt_answers`) with question snapshot types.
- [x] Scoring helpers + server-owned deadline/tolerance rules (pure unit tests).
- [x] Exam service: start attempt, resume payload (no key leak), autosave, flag, audio plays, section advance, submit/score.
- [x] Student exam UI + Server Actions (navigator, timer display, autosave, submit).
- [x] Dashboard start/resume simulation; basic post-submit result + review pages.
- [x] Integrity unit/integration tests; lint/typecheck/test/build; mark Phase 4 done.

## Decisions
- Phase 1–3 complete. Phase 4 is simulation exam engine; full practice mode + history polish is Phase 5.
- Server owns section deadlines; browser timer is display-only; answer writes tolerate max 5 s past deadline.
- Snapshot questions + answer keys into the attempt at start so later content edits cannot change scoring.
- Client payloads never include `isCorrect` or `explanation` while the attempt is in progress.
- Submit is idempotent; students may only load their own attempts.
- Audio play counts are recorded server-side (max 3); media still served via authenticated `/api/media/[id]`.
- Package config (order, durations, points, pass mark) drives the attempt — never hardcoded exam rules.
- Seed adds a published reading-only package for simulation while the full R+L sample stays draft until listening audio exists.
- Basic results + review ship with Phase 4 so scoring is usable; richer history/weakest-categories UI is Phase 5.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 4 final: lint and typecheck passed.
- Vitest unit: 33 tests passed (includes scoring/integrity stripping).
- Vitest integration: 9 real-MySQL tests passed (auth + exam engine integrity).
- Database check passed: attempts tables present, utf8mb4, Hangul/emoji, UTC round-trip.
- Playwright: 4 tests passed at 375px.
- Production build passed (exam/results routes included).
- Seed verified: published reading simulation package available on dashboard.
