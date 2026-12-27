# Progress
Last updated: 2026-12-27 19:38 UTC
Current phase: 11 — Quality
Next step: Visual pass of the live app at 375 and 1440, light and dark. Check overflow and contrast, then fix what the screenshots show. Do not commit or push PROMPT.md.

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
- [x] 11.freeze Mobile freeze diagnosis and fix (evidence below). Integration and e2e not re-run in this step.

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
- Question order is frozen when the member starts an attempt, not when the package is saved. Reading stays in positions 1–N and listening follows, so a full exam is 1–20 reading and 21–40 listening. Options shuffle in the same step. Resume does not shuffle again. Official HRD Korea open-test files were not copied; the six practice packages are original.
- The mobile freeze was a view-transition snapshot, not MySQL or `next dev`. The page boundary no longer snapshots the whole route (`default="none"`, no pathname key). Header and bottom nav are not named view-transition participants. The before-paint guard skips admin, exam, reduced motion, and any snapshot still up after 180ms. `duration: 0s` is not used. The progress bar stays until `[data-route-skeleton]` is gone and offers a full-navigation retry after 8 seconds. The database pool is cached on `globalThis` in production so a duplicated server bundle cannot open a second pool. `scroll-behavior` is `auto`. Route skeletons are `min-h-dvh` so a streamed fallback does not pin the footer in the first viewport.

## Known issues
- Fullscreen API unsupported on some mobile browsers — full-viewport fixed layout is the fallback.
- Losing the device cookie mid-attempt requires admin reset (or finishing is blocked).
- Test DB needed migration 0008 applied separately from app DB.
- Phase 11.2 visual review is not finished. Integration and e2e were not re-run after the freeze fix or the practice bank.
- Practice-bank audio is generated with edge-tts on this machine (`pnpm db:seed-bank`). A fresh install needs that tool, or listening files will be missing. Re-running the seed skips packages that already exist.

## Freeze diagnosis (2026-12-27)

Serving is `node .next/standalone/server.js` via systemd `eps-topik` (`NODE_ENV=production`, port 3000). Not `next dev`. Before this fix the unit had 0 restarts since 17:48 UTC and RSS about 208 MB. After restart: 0 restarts, RSS about 87 MB, `/api/health` `{"status":"ok","database":"ok"}`. Journal after restart has no errors. An earlier `ChunkLoadError` at 17:43 was the previous process during a rebuild.

Not the cause: server TTFB (`/` about 8–36 ms, `/api/health` about 6 ms), MySQL (`Slow_queries` 0, `Threads_connected` 6), console errors (none in the phone probes), or a request loop. Scroll on a 375 px page at 4x CPU produced 0 long tasks, so backdrop-blur was not the measured freeze. It was still removed from the sticky member nav, admin header, and login card.

Cause 1 — a view-transition snapshot covered the page and the named header could not be clicked. Next.js documents that `::view-transition { pointer-events: none }` does not restore hit-testing on named participants. Before, on `https://exam.sure-wave.boxd.sh` at 375 px, 4x CPU, 150 ms latency, 1.6 Mbps: 250 ms after tapping Masuk the URL was `/login`, `document.__reactViewTransition` was set, the progress bar was already gone, main text was "Memuat halaman", and the header hit-test failed. Content was ready at 1133 ms. The same header miss happened on a slow-3G throttle. An earlier localhost probe showed `/login?_rsc` taking 3767 ms while the old page stayed up, then the bar cleared as the skeleton appeared under the snapshot. After the fix, the same moderate probe kept the header clickable, left the view transition unset, and showed the bar while the route was still loading. A later confirm (4x CPU, 150 ms): at 250 ms still on `/`, bar visible, header clickable, no view transition; login content at 2470 ms; bar cleared; no console errors.

Cause 2 — reduced motion was not stuck on the build that was already deployed (`animation: none`, not `duration: 0s`). Before: reduced-motion probe at 250 ms had no view transition and a clickable header. The guard now skips `startViewTransition` on reduced motion so a zero-duration snapshot cannot stick.

Cause 3 — first-load layout shift, measured after the navigation fix. The homepage HTML contains both `data-route-skeleton` and the real hero, so the short fallback paints with `footer.mt-auto` in the viewport and the streamed page pushes the footer down. Lighthouse mobile on that build: performance 86, accessibility 96, CLS 0.173, only shift node `footer.mt-auto` (ended at top 4176). After `min-h-dvh` on the skeletons: performance 96, accessibility 96, CLS 0, FCP 1.0 s, LCP 1.0 s, TBT 230 ms, speed index 1.2 s, 0 shifts. A Lighthouse run of the pre-fix build was not captured.

Cause 4 — the production pool was not stored on `globalThis`. `Max_used_connections` 13 with `connectionLimit` 10 fits a second pool from a duplicated server bundle. It was not the tap-freeze. The pool is now reused in production.

Homepage initial assets after the fix: 15 files, 931521 bytes uncompressed. The `motion` chunk is not in that document (the FAQ accordion no longer imports it). Prefetch of `/login` can still download it.

## Last check results (lint / typecheck / test / build)
- Practice bank (2026-12-27 19:06 UTC): lint OK · typecheck OK · unit 80/80 · build OK (Next.js 16.5.3). Six published packages, 240 original questions (120 reading, 120 listening with audio). Images: 24 icons, 18 signs, 6 tables. Shuffle settings turned on. Live standalone restarted; health 200. Integration and e2e not re-run.
- Media path (2026-12-27 19:38 UTC): standalone cwd is `.next/standalone`, so `./storage` missed the real files and images/audio returned 404. Relative storage now falls back to the app directory. Authenticated media check: 200, image/png, 6122 bytes. Simulation still opens listening only after reading; the question list now shows 21–40 as not yet open. typecheck OK · unit 83/83 · build OK · health 200.
- Freeze fix (2026-12-27 18:38 UTC): lint OK · typecheck OK · unit 74/74 · build OK (Next.js 16.5.3). Integration and e2e not re-run. Live standalone restarted; health ok. Lighthouse mobile after the skeleton height fix: performance 96, accessibility 96.
- Phase 14.6 (2026-12-27 18:05 UTC): lint OK · typecheck OK · unit 71/71 · build OK (Next.js 16.5.3). E2E re-run of the two logout failures: 2/2 passed after portaling overlays above the bottom nav. Screenshots at 375/430/1440: no horizontal overflow. `eps-topik` and `exam-mysql-1` restarted; `/api/health` returned `{"status":"ok","database":"ok"}`.
- Phase 13.10 (2026-12-27 16:37 UTC): lint OK · typecheck OK · unit 71/71 · build OK (Next.js 16.5.3). Integration and e2e not re-run; phases 11.2 and 11.3 stay open.
- Phase 12.6 (2026-12-27): lint OK · typecheck OK · unit 52/52 · build OK (Next.js 16.5.3). Integration and e2e not re-run in this step.
- Phase 11.1 e2e: 7/7 passed (auth, exam lock/resume/auto-submit, health)
- Phase 10: lint OK · typecheck OK · unit 52 · build OK (2026-12-27)
- Phase 9: lint OK · typecheck OK · unit 49/49 · build OK
- Phase 8: green (4a5a636 / live deploy 0a3e2b2)
