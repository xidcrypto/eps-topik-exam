# Progress
Last updated: 2026-12-27 14:00 UTC
Current phase: 4 — Exam engine
Next step: Implement attempts schema + migration, then scoring, exam service, actions, UI, integrity tests.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [x] 3 Admin content
- [ ] 4 Exam engine
- [ ] 5 Results and practice
- [ ] 6 Admin reporting
- [ ] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
- [ ] Attempts schema + migration (`attempts`, `attempt_answers`) with question snapshot types.
- [ ] Scoring helpers + server-owned deadline/tolerance rules (pure unit tests).
- [ ] Exam service: start attempt, resume payload (no key leak), autosave, flag, audio plays, section advance, submit/score.
- [ ] Student exam UI + Server Actions (navigator, timer display, autosave, submit).
- [ ] Dashboard start/resume simulation; basic post-submit result page.
- [ ] Integrity unit/integration tests; lint/typecheck/test/build; mark Phase 4 done.

## Decisions
- Phase 1–3 complete. Phase 4 is simulation exam engine; full practice mode + history polish is Phase 5.
- Server owns section deadlines; browser timer is display-only; answer writes tolerate max 5 s past deadline.
- Snapshot questions + answer keys into the attempt at start so later content edits cannot change scoring.
- Client payloads never include `isCorrect` or `explanation` while the attempt is in progress.
- Submit is idempotent; students may only load their own attempts.
- Audio play counts are recorded server-side; media still served via authenticated `/api/media/[id]`.
- Package config (order, durations, points, pass mark) drives the attempt — never hardcoded exam rules.

## Known issues
- Sample seed package stays draft (listening audio placeholders). Publish a reading-only package (or upload audio and publish) to exercise simulation end-to-end.

## Last check results (lint / typecheck / test / build)
- Phase 3 final: all green (see previous checkpoint).
