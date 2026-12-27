# Progress
Last updated: 2026-12-27 17:45 UTC
Current phase: 14 — Compact member screens
Next step: Phase 14 checks passed. Phases 11.2 and 11.3 remain open. E2E was not re-run after the selector updates.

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
- [x] 12 Light theme, SPA, overlays, motion
- [x] 13 Admin SaaS
- [x] 14 Compact member screens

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
- [x] 11.1 Playwright: lock, resume, auto-submit, mobile viewport (7/7 e2e green)
- [ ] 11.2 Visual pass 375/1440 light+dark; overflow/contrast fixes
- [ ] 11.3 Full suite lint/typecheck/test/integration/e2e/build; record results; push/deploy if ready

### Phase 12 — Light theme, SPA, overlays, motion (section 10D)
- [x] 12.1 Light default: no system follow, visitor toggle, admin default, WCAG light tokens
- [x] 12.2 SPA: persistent chrome, view transitions, progress bar, prefetch, suspense, scroll restore
- [x] 12.3 Optimistic safe actions with rollback; URL filters already used; instant exam questions
- [x] 12.4 Overlays: focus trap, back-closes, drawer, sheet, command palette, tooltip, lightbox, unsaved warn, locked exam confirms
- [x] 12.5 Motion: stagger, hover, counters, confetti, blobs/glass on landing+login only; exam stays calm
- [x] 12.6 lint, typecheck, test, build; record real results

### Phase 13 — Admin SaaS (section 7C)
- [x] 13.1 Document requirements in AGENTS.md and PROGRESS.md
- [x] 13.2 Schema: soft delete, question revisions, indexes for 100k attempts
- [x] 13.3 Layout: grouped collapsible sidebar, sticky header, breadcrumbs, notifications, profile, mobile drawer
- [x] 13.4 Overview: KPI deltas, sparklines, charts, live exams, attention, date presets
- [x] 13.5 Reusable data table: server search/sort/page, column visibility, bulk actions, CSV/XLSX/PDF
- [x] 13.6 Question editor: live preview, autosave draft, duplicate, version history
- [x] 13.7 Media library (player, unused) and CSV/XLSX import wizard
- [x] 13.8 Package builder drag-and-drop, member profile, printable report and practice certificate
- [x] 13.9 Security: last admin, typed bulk delete, audit before/after, soft delete restore
- [x] 13.10 Tests plus lint, typecheck, test, and build; record real results

### Phase 14 — Compact member screens (section 10E)
- [x] 14.1 Document requirements in AGENTS.md and PROGRESS.md
- [x] 14.2 Header: one row, menu sheet, no duplicate top menu
- [x] 14.3 Landing: hero, preview, facts, 3 steps, no blobs
- [x] 14.4 Exam and practice screen: compact chrome, options, bottom bar
- [x] 14.5 Result screen: ring, counts, review filters
- [x] 14.6 Screenshots at 375/430/1440, fix overflow, lint/typecheck/test/build

## Decisions
- Phases 9→10→11 sequential; commit after each numbered task. Phase 12 was requested before 11.2/11.3 and is implemented now; 11.2/11.3 stay open.
- Design tokens stay CSS variables; primary still comes from admin appearance settings.
- Lucide-react for icons; toast via lightweight client provider.
- Exam lock device binding uses a random token in httpOnly cookie (`eps_attempt_device` = `attemptId.token`).
- Exam lock settings under exam group; frozen into attempt config at start.
- With lock on, simulation section timer starts only after rules confirm (not at attempt insert).
- One active in-progress attempt per member across modes/packages.
- AppChrome hides site header/footer on `/exam/*` for lock + cleaner CBT.
- Mobile CBT keeps Submit always visible (aside navigator can collapse).
- Visitor theme key is `eps-theme` (`light` | `dark`). Missing key uses admin `defaultTheme`. Stored `system` is coerced to `light`.
- Overlay history is disabled on `/exam/*` so exam lock keeps owning the back button.
- Optimistic UI is limited to answer select and unsure flag. Submit and scores wait for the server.
- Motion animates transform and opacity only. Chart and progress fills use scaleX/scaleY. Blobs and glass stay on landing and login/register.
- Phase 13 keeps one admin app and one login. Soft delete uses `deleted_at` on questions, packages, and media. Pending accounts are inactive members (approval already sets `active=false`). Overview numbers are SQL aggregates, not full attempt scans. PDF export is a real file and sanitizes formula-like cells. Deactivating another admin is allowed only when another active admin remains.
- Question autosave writes drafts only, and refuses to change a published or trashed question. Restoring a revision writes a new revision instead of rewriting history. Identical snapshots are not stored again.
- Spreadsheet import reads CSV and .xlsx (worksheet XML, 2 MB, 500 rows) without a spreadsheet library. Soft-deleted media stays readable so an attempt snapshot can still play it. A new question cannot attach trashed media.
- A published package must match the exam setting's question count per section and may only contain published questions. Missing listening audio warns but does not block, because the sample package uses placeholders. Practice certificates and print reports are marked not official.
- Package soft delete sets `deleted_at` and status `draft`, keeps question links, and restore clears `deleted_at` only. Saves are refused while a package is in the trash. Bulk delete requires the exact phrase `HAPUS`.
- Audit writes and activity reads redact secret-key values and any `$argon2` string to `[redacted]`. Settings changes are logged as `before`/`after` through the same helper. Another admin can be deactivated only when at least one other active admin remains; self-deactivation stays blocked.
- Media and categories stay under Konten so those tools are not hidden. The public site header and footer are hidden on `/admin`.
- Admin and exam routes do not use a view transition. A stuck `::view-transition` snapshot covers the real page. Reduced motion uses `animation: none` instead of `0s`, which never finishes the snapshot.
- Phase 14 keeps exam lock, the server timer, and settings. The public header is logo + short name + menu only, so it cannot wrap beside the member bottom nav. Early submit stays in the exam menu; the bottom bar shows Kumpulkan only on the last question.

## Known issues
- Fullscreen API unsupported on some mobile browsers — full-viewport fixed layout is the fallback.
- Losing the device cookie mid-attempt requires admin reset (or finishing is blocked).
- Test DB needed migration 0008 applied separately from app DB.
- Phase 11.2 visual review and 11.3 full check suite are not finished.

## Last check results (lint / typecheck / test / build)
- Phase 14.6 (2026-12-27 17:42 UTC): lint OK · typecheck OK · unit 71/71 · build OK (Next.js 16.5.3). Screenshots at 375/430/1440: no horizontal overflow; header 57–65 px, one row; short exam question fits at 375×667 without scrolling; result score, counts, and time used fit above the fold at 375. E2E not re-run after selector updates. `eps-topik` and `exam-mysql-1` restarted; `/api/health` returned `{"status":"ok","database":"ok"}`.
- Phase 13.10 (2026-12-27 16:37 UTC): lint OK · typecheck OK · unit 71/71 · build OK (Next.js 16.5.3). Integration and e2e not re-run; phases 11.2 and 11.3 stay open.
- Phase 12.6 (2026-12-27): lint OK · typecheck OK · unit 52/52 · build OK (Next.js 16.5.3). Integration and e2e not re-run in this step.
- Phase 11.1 e2e: 7/7 passed (auth, exam lock/resume/auto-submit, health)
- Phase 10: lint OK · typecheck OK · unit 52 · build OK (2026-12-27)
- Phase 9: lint OK · typecheck OK · unit 49/49 · build OK
- Phase 8: green (4a5a636 / live deploy 0a3e2b2)
