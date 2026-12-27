# AGENTS.md — EPS-TOPIK Exam Simulation Website

## 0. Start Here (Every Session)
1. Read this file, then `PROGRESS.md` in the project root.
2. If `PROGRESS.md` does not exist, create it from the template in section 14 and start Phase 1.
3. If it exists, run `git status` and `git log --oneline -15`, inspect any uncommitted work, then continue from **Next step**. Do not restart or rewrite finished phases.
4. If `PROGRESS.md` and the code disagree, trust the code, verify it, and fix `PROGRESS.md`.

## 1. Goal
A practice and exam simulation website for Indonesian workers preparing for EPS-TOPIK. The UI is in **Indonesian**; question content is in **Korean**; code, comments, and docs are in English. It is not an official HRD Korea site: state this in the footer.

## 2. Stack
- Next.js 16 (latest stable, App Router, Turbopack), React 19, TypeScript `strict`
- Node.js 24 LTS, pnpm
- MySQL 8.4 LTS
- Drizzle ORM + `mysql2`, migrations via `drizzle-kit`
- Tailwind CSS 4, shadcn/ui
- Zod for all input validation
- Custom auth: database sessions, `httpOnly` cookies, Argon2id password hashing
- Vitest (unit/integration), Playwright (E2E)

Check the latest stable version and docs before installing a package. No canary/beta. Pin versions with the lockfile.

## 3. Next.js 16 Rules
- Server Components by default; `"use client"` only for interactive parts.
- `params`, `searchParams`, `cookies()`, `headers()` must be awaited.
- Use `proxy.ts`, not `middleware.ts`.
- `proxy.ts` is only for early redirects. Re-check auth and role in every Server Action, Route Handler, and data query.
- Mutations use Server Actions. Route Handlers only for audio, images, upload, export, tracking, and health.
- `next lint` no longer exists; run ESLint directly.

## 4. Folder Structure
```
src/
  app/
    (public)/        landing, login, register, privacy, terms, faq
    (member)/        dashboard, practice, exam, results, history
    (admin)/admin/   dashboard pages (section 7)
    api/             media/[id], upload, export, track, health
  components/        ui/, exam/, admin/
  server/            db/, auth/, services/, actions/
  lib/               validation/, scoring.ts, env.ts, settings/
drizzle/             migrations
storage/             audio and images (outside public/, gitignored)
scripts/             seed.ts, create-admin.ts
tests/
```

## 5. Exam Format
| Section | Questions | Points | Time |
|---|---|---|---|
| Reading (읽기) | 20 | 50 | 25 min |
| Listening (듣기) | 20 | 50 | 25 min |

- 4 options, 1 correct answer, 2.5 points per question.
- Section order, duration, question count, and passing score live in package config (defaults from admin Settings → Exam). Never hardcode exam rules in feature code.
- Admins set the practice passing score per sector. Tell users that real selection also depends on ranking and quota.
- Changing exam settings must **not** alter attempts already started (snapshots freeze config at start).

## 6. Member Features
- Register, login, logout
- Simulation mode (timed, CBT-like) and practice mode (by category, instant explanations)
- Question navigator, "unsure" flag, answer autosave
- Resume an attempt after refresh or lost connection
- Results: score per section, explanations, history, weakest categories

## 7. Admin Dashboard (`/admin`)
| Menu | Content |
|---|---|
| Overview | Total and new members, active users, exams today, average score, pass rate, trend charts |
| Recap | Daily/weekly/monthly recap by package, sector, and section; CSV and XLSX export |
| Visitors | Page views, unique visitors, top pages, device, browser, referrer, online in last 5 minutes |
| Exam Results | Attempts with filters (date, package, member, pass/fail), answer detail, ranking, export |
| Members | Search, detail and history, deactivate, reset password, revoke sessions |
| Questions & Packages | CRUD text/image/audio, draft/published, CSV import with preview and per-row errors |
| Question Analysis | Correct rate, most chosen option, too easy/hard questions, weakest categories |
| Announcements | Create, schedule, hide (also editable under Settings → Content) |
| Settings | Full site settings (section 7B); applied globally without redeploy |
| Activity Log | Who did what and when |

Rules:
- All numbers come from the database; no dummy data.
- Date range filters; day boundaries follow the configured site timezone (default Asia/Jakarta).
- Server-side pagination, search, and sorting.
- Risky actions need a confirmation dialog and are logged.
- CSV/XLSX export must be safe from formula injection.
- Self-built visitor tracking: no raw IPs (hash with a daily salt), ignore bots, delete raw data after retention days (setting), keep daily aggregates, explain it on the privacy page.
- Sidebar becomes a drawer on mobile.

## 7C. Professional admin SaaS (MANDATORY — `/admin`, UI text in Indonesian, light theme first)
Upgrade the existing admin dashboard. Do not add a second admin app or a separate login. Keep Server Components, exam lock, and answer-key secrecy.

### A. Layout
- Collapsible sidebar with grouped menus: **Ringkasan**; **Konten** (soal, paket, pengumuman); **Peserta**; **Laporan** (hasil, rekap, pengunjung, analisis); **Sistem** (pengaturan, admin, log).
- Sticky header with breadcrumbs, command palette (Ctrl/Cmd+K), notifications, and a profile menu.
- Mobile: drawer sidebar, tables become cards, filters in a bottom sheet.

### B. Overview
- KPI cards with change versus the previous period and sparklines.
- Charts: registrations, attempts, pass rate, score distribution, section performance.
- Live panel: exams in progress, remaining time, violations.
- Recent activity and a “needs attention” list (pending accounts, broken audio, hardest questions).
- Global date-range picker with presets. Day boundaries follow the site timezone.

### C. Data tables (one reusable component)
- Server-side search, filters, sorting, and pagination.
- Column visibility, sticky header, bulk actions, and filters saved in the URL.
- CSV, XLSX, and PDF export that respects the active filters and stays safe from formula injection.

### D. Management
- Question editor with a live exam preview, autosave draft, duplicate, and version history.
- Media library with an audio player and unused-file detection.
- CSV/XLSX import wizard: upload, map columns, validate, preview, import.
- Package builder with drag and drop and a completeness check.
- Member profile with score history, attempts, sessions, and actions.
- Printable result report and a practice certificate, clearly marked as not official.

### E. Admin security
- Roles stay `admin` and `member`. Re-check the admin role on the server for every action and export.
- Confirmation for risky actions; typed confirmation for bulk delete; soft delete with restore.
- Audit log stores before and after values. Never log passwords, hashes, session tokens, or device tokens.
- Prevent removing or deactivating the last active admin.

### F. Quality
- Real database data only. Indexes and aggregated queries must stay fast with 100k attempts (do not load every attempt row into the overview).
- Skeleton, empty, and error states. Consistent spacing and typography. Indonesian date and number formats. No currency.
- Tests cover export safety, last-admin protection, audit redaction, and soft delete. End the phase with lint, typecheck, test, and build, and record the real results.

## 7A. Single Login For All Roles (MANDATORY)
- One login page at `/login` for admin and member. No separate admin login page or route. No role selector on the form.
- After verifying email and password, the server reads `role` from the database.
- Redirect: admin → `/admin`, member → `/dashboard`.
- Public registration creates **members** only. Admins are created by `scripts/create-admin.ts` or by another admin.
- Role value is `member` | `admin` (renamed from `student`; use a migration when the DB already exists).
- Check role on the server for every page, Server Action, and Route Handler. A member opening `/admin` gets **403 Forbidden** (not a soft hide).
- Logged-in users opening `/login` or `/register` are redirected to their dashboard (`/admin` or `/dashboard`).
- Wrong email or password uses one generic error message. Rate-limit login (limits come from settings when configured).

## 7B. Site Settings (`/admin/settings`) — Applied Globally Without Redeploy
All site configuration is editable in the admin panel and stored in the database. Code must read settings through the typed settings service, not hardcode values that have a setting.

| Tab | Keys (examples) |
|---|---|
| General | site name, tagline, logo, favicon, contact, footer text, disclaimer, timezone |
| Appearance | primary color, default theme, landing page texts and banner, show/hide sections |
| SEO | title, description, Open Graph image, indexing on/off |
| Exam | default duration, question count, section order, passing score per sector, question/option shuffle, audio play limit, max attempts, when explanations are shown |
| Login & accounts | login page title and image, open/close registration, admin approval of new accounts, session lifetime, login rate limit |
| Content pages | privacy, terms, FAQ, announcements |
| Maintenance | on/off with custom message (admins can still sign in at `/login` and use `/admin`) |
| Visitors | tracking on/off, data retention days |

Rules:
- One typed settings service with a Zod schema and a safe default per key.
- Cache reads; invalidate the cache on every save so changes apply immediately.
- Only admins can change settings. Log every change with old and new value (audit log).
- Validate uploads and colors. No raw HTML or custom scripts in free-text fields (plain text / markdown-safe plain only).
- Reset-to-default per tab, with confirmation.
- Exam setting changes must not affect attempts already started.
- Secrets stay in `.env` and never appear in the panel.

## 8. Database Schema
| Table | Main columns |
|---|---|
| `users` | unique email, password_hash, name, role (`member`/`admin`), active |
| `sessions` | token_hash, user_id, expires_at |
| `categories` | name, section (`reading`/`listening`) |
| `media` | type, path, mime, size, deleted_at |
| `questions` | category_id, prompt, passage, image_id, audio_id, explanation, status, deleted_at |
| `question_revisions` | question_id, actor_id, snapshot JSON, created_at |
| `options` | question_id, position (1–4), text/image_id, is_correct |
| `packages` | title, duration and passing config, status, deleted_at |
| `package_questions` | package_id, question_id, position |
| `attempts` | user_id, package_id, mode, status, question snapshot, started_at, section deadlines, scores |
| `attempt_answers` | attempt_id, question_id, option_id, flagged, audio_plays, updated_at |
| `page_views` | visitor_hash, path, referrer, device, browser, created_at |
| `daily_stats` | date, page_views, unique_visitors, attempts, average_score |
| `announcements` | title, body, starts_at, ends_at, status |
| `settings` | key, value (JSON; typed groups via settings service) |
| `audit_logs` | actor_id, action, target, created_at |

- `utf8mb4` on all tables (required for Hangul).
- Store UTC; display in the configured site timezone.
- Unique `(attempt_id, question_id)`; autosave uses upsert.
- Snapshot questions and answer keys server-side when an attempt starts, so later edits do not change old results.
- Change the schema only through migration files.

## 9. Exam Integrity (MANDATORY)
- The server owns timers and deadlines; the browser timer is display only.
- Reject answers after the deadline (max 5 s tolerance).
- NEVER send `is_correct` or explanations to the client before the attempt is finished. In practice mode, send them only for a question already answered and locked (or per exam setting for when explanations show).
- Score on the server; submit is idempotent.
- Members can access only their own attempts.
- Serve audio through `/api/media/[id]` with a session check and HTTP Range support (needed for iPhone Safari).
- Record the audio play limit on the server (default from exam settings).
- Start audio from a user tap; mobile browsers block autoplay.

## 10. Security, UI, Content
- Rate limit login and register (values from settings).
- Uploads: check MIME from file content, limit size, rename to UUID.
- Render question and CMS text as plain text; no `dangerouslySetInnerHTML` for user/admin free text.
- Validate env with Zod at startup. Provide `.env.example`; never commit secrets.
- Create admins with `scripts/create-admin.ts`; no default password.
- Mobile-first, test at 375 px, touch targets at least 44 px.
- Typography: **Plus Jakarta Sans** for UI text; **Noto Sans KR** for Korean question content (via `next/font`). Dark mode; keyboard navigation; loading, empty, and error states.
- Write original questions. Do not copy questions, images, or audio from official exams, books, or sites without permission.
- Seed one sample package (20 reading + 20 listening) labeled as sample. If audio is missing, mark placeholders clearly.

## 10A. Premium UI/UX (MANDATORY — whole site, UI text in Indonesian)
Build a cohesive design system first, then apply it site-wide. Original design (not a generic template look). Stack: shadcn/ui, Tailwind, Lucide icons.

### Design system
- Color tokens derived from admin primary color (light + dark); semantic success/warning/destructive.
- Typography scale: Plus Jakarta Sans (UI), Noto Sans KR (Korean content).
- Spacing, radius, and shadow tokens; consistent focus rings.
- Light and dark mode. Default is light and does not follow the system theme (section 10D). Dark is an optional visitor toggle; the admin default still applies when the visitor has not chosen.

### Screens
| Area | Requirements |
|---|---|
| Landing | Hero, features, how it works, exam packages, FAQ, footer |
| Login | Split layout on desktop; clean card on mobile (single form for all roles) |
| Member dashboard | Progress, score trend, weak categories, continue last attempt, recommended packages |
| Admin | Collapsible sidebar, stat cards, charts, powerful tables |
| Exam (CBT) | Top bar with timer + section; large Korean text; big answer cards; question number grid; flag; previous/next; font size control; image zoom; clear audio player; autosave indicator |
| Results | Score animation, pass/fail, section breakdown, review with filters |

### Quality of interaction
- Skeletons, empty states, error states, toasts.
- Subtle motion that respects `prefers-reduced-motion`.
- Mobile-first from **375 px**, safe-area insets, WCAG AA contrast, Lighthouse **90+** on mobile.

## 10B. Exam Lock (MANDATORY — simulation and practice)
Hard lockdown while an attempt is active so the experience matches a real CBT.

### Before start
- Rules screen, optional audio test (listening), **Start** button with confirmation.

### During attempt
- Distraction-free layout: **no** site navbar, footer links, or exit button.
- The only way out is **Submit**, which shows a summary of unanswered questions and requires confirmation.
- Request fullscreen where supported; fall back to full-viewport layout (iPhone Safari).
- Block in-app navigation and the browser back button; warn on refresh or tab close (`beforeunload`).
- Any visit to another member page while an attempt is active **redirects back** to the attempt. **Logout is disabled**.
- Detect tab switching and leaving fullscreen: show a warning and **log the violation on the server**.
  - Simulation: auto-submit after the configured violation limit.
  - Practice: warn only (no auto-submit from violations).
- **One active attempt per member** and **one active device per attempt** (device token bound server-side).
- Lost connection or crash: resume the same attempt; queue unsaved answers client-side. The **server timer keeps running** and auto-submits at the deadline even if the browser is closed.
- Practice mode without a time limit has a **Finish practice** button that saves and ends it.

### Admin controls (Settings → Exam + attempt tools)
- Lock on/off per mode (`simulation` / `practice`).
- Violation limit (simulation).
- Admins can view violations on an attempt and **force-end** or **reset** an attempt.

Schema additions (via migration): attempt device token, violation count/log, lock flags frozen into attempt config snapshot.

## 10D. Light theme, SPA feel, overlays, and motion (MANDATORY)
Keep Server Components and the App Router. Do not break exam lock, answer-key secrecy, or existing tests.

### A. Light theme first
- Default theme is **light** for new visitors. Do **not** follow `prefers-color-scheme` automatically.
- Dark mode is an optional visitor toggle (persisted in `localStorage`, applied before paint). It overrides the admin default for that browser only.
- Admin Settings → Appearance sets the default (`light` or `dark`) for visitors who have not chosen. A stored `system` value is treated as `light`.
- Clean light look: off-white background, white cards, soft shadows, one primary color from admin settings, subtle primary gradient accents. Text contrast meets WCAG AA.

### B. SPA feel
- No full page reloads for in-app navigation. Use `next/link` and the App Router.
- Persistent layouts: site header, admin sidebar, and member bottom navigation stay mounted and must not flash on navigation.
- Page transitions use React `<ViewTransition>` where supported, with an instant fallback. Exam routes stay calm (no directional slide).
- Prefetch main links, stream with Suspense and skeletons, and show a top progress bar during navigations.
- Optimistic updates only for safe actions (answer select, unsure flag), with rollback when the server rejects. Never optimistic for scores or submit.
- Filters, tabs, and pagination stay in the URL. Restore scroll position on back.
- Switching exam questions is client state only — instant, no reload.

### C. Overlays
- Modals for confirmations, drawers for detail and edit, bottom sheets on mobile, admin command palette (Ctrl/Cmd+K), toasts, tooltips, image lightbox.
- Focus trap, Esc and backdrop close, scroll lock, stacked z-index. The browser back button closes the top overlay first (not on `/exam/*`, where exam lock owns history).
- Exam lock dialogs that require a choice cannot be dismissed with Esc or the backdrop.
- Warn before leaving a form with unsaved changes.

### D. Effects (Motion)
- Use the `motion` package: staggered card entrance, hover lift, button press, animated counters and charts, progress rings, smooth accordion and tabs, confetti on a passing result.
- Soft gradient blobs and glass only on the landing and login/register pages.
- The exam screen stays calm: no decorative motion.
- Animate only `transform` and `opacity`. Respect `prefers-reduced-motion`. Keep transitions short so mid-range phones stay smooth and Lighthouse mobile can stay 90+.

## 10C. Quality gates for UI/UX and Exam Lock
- Playwright tests for lock, resume, auto-submit, and mobile viewport.
- Review every screen at **375 px** and **1440 px** in light and dark themes; fix overflow and contrast.
- End of phase: `pnpm lint`, `typecheck`, `test`, `test:integration`, `test:e2e`, `build` — record real results in `PROGRESS.md`.

## 10E. Compact member screens (MANDATORY — landing, exam, practice, results)
Mobile first at 375–430 px, then desktop. Light theme first. UI text in Indonesian. Keep the teal brand color (or the admin primary color), Plus Jakarta Sans, and Noto Sans KR. Clean off-white background, white cards, radius 12–16 px, 4/8 px spacing. Do not change exam lock, the server timer, security rules, or admin-editable settings.

### A. Header (all non-exam pages)
- One row, 56–64 px: logo + short name, menu button. Never wrap. Respect safe areas.
- Menu opens as a sheet: Dasbor, Latihan, Riwayat, theme toggle, Keluar. Guests see Masuk and Daftar.
- No duplicate top menu when bottom navigation is shown.

### B. Landing page
- Hero: headline 34–40 px, subtitle max 3 lines, full-width primary button, secondary below. Headline and button visible without scrolling.
- Guests: "Mulai latihan gratis". Members: "Lanjutkan belajar" with latest progress.
- Product preview built in HTML/CSS: exam card with timer, Korean question, 4 options.
- No faded grid and no blurry blobs; one subtle accent only.
- Sections: facts from the database, features, 3 steps, format 읽기 and 듣기, exam packages, FAQ, final CTA, footer with privacy, terms, and the "not an official HRD Korea site" disclaimer.
- No fake testimonials, user counts, or pass rates.

### C. Exam and practice screen
- Compact sticky header (max 64 px): "1/20", timer, menu button; thin progress bar below.
- Font size as A− / A+ inside the menu. Save status as a small icon with "Tersimpan". Do not show "Siap", "100", or "timer di server".
- No "Pertanyaan" heading and no nested cards.
- Passage in a tinted box, then the question, then 4 options about 56 px high, numbered ①②③④, with a clear selected state.
- Sticky bottom bar: Sebelumnya, Daftar soal, Berikutnya (Kumpulkan on the last question).
- "Daftar soal" opens a bottom sheet with the number grid: answered, unsure, empty.
- Flag is a small icon button. Timer turns amber under 5 minutes and red under 1 minute.
- Listening questions have a clear audio player with remaining plays.
- A typical short question with 4 options fits on an iPhone without scrolling.
- Submit stays available from the menu so an attempt can still be finished before the last question. Exam lock is unchanged: no exit except submit.

### D. Result screen
- Score ring, pass status, correct/wrong/empty counts, and time used are visible without scrolling.
- Passing-score disclaimer is a small note below, not a banner.
- Buttons: Lihat pembahasan (primary), Ulangi, Ke dasbor.
- Review list with filters (salah, kosong, ragu) and weakest categories.
- Encouraging message for low scores. Confetti only when passing.

### E. Checks
- Subtle animation. Respect reduced motion. WCAG AA contrast.
- Screenshot every screen at 375, 430, and 1440 px, inspect them, and fix wrapping and overflow.
- End the phase with lint, typecheck, test, and build. Record the real results.

## 11. Commands
Create these scripts in `package.json`:
```
pnpm dev
pnpm build && pnpm start
pnpm lint          # eslint .
pnpm typecheck     # tsc --noEmit
pnpm test
pnpm test:e2e
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

## 12. Phases
Each phase ends only when its checks pass.

| # | Phase | Done when |
|---|---|---|
| 1 | Setup: project, git, env, database, migrations, health | App builds, migrations run |
| 2 | Auth and roles | Single login, member/admin roles, register, logout, admin 403 guard tested |
| 3 | Admin: questions, media, packages, sample seed | Full CRUD works |
| 4 | Exam engine: attempt, timer, autosave, scoring | Integrity tests pass |
| 5 | Results, history, practice mode | Member flow works end to end |
| 6 | Admin: overview, recap, results, members, analysis, export, CSV import | Numbers match database |
| 7 | Visitors, announcements, **full settings panel**, activity log | All section 7 menus work; settings apply without redeploy |
| 8 | Hardening, E2E, deploy (`output: "standalone"`, systemd, Caddy/Nginx, backups of MySQL and `storage/`), README | Definition of Done met |
| 9 | Premium UI/UX (section 10A): design system, landing, login, dashboards, CBT exam UI, results polish | Visual + interaction DoD for UI |
| 10 | Exam lock (section 10B): rules screen, lockdown layout, violations, device bind, admin force-end | Lock integrity tests pass |
| 11 | Quality (section 10C): Playwright lock/resume, 375/1440 theme review, full check suite | Lighthouse/mobile and checks green |
| 12 | Light theme, SPA, overlays, motion (section 10D) | Theme does not follow the system; navigation feels instant; overlays and motion respect exam lock |
| 13 | Admin SaaS (section 7C): layout, overview, data tables, management, security | Professional `/admin` on real data; exports and last-admin checks tested |
| 14 | Compact member screens (section 10E): header, landing, exam/practice, results | Mobile-first screens; no wrap; checks recorded |

## 13. Checkpoint Rules (MANDATORY)
The session can end at any moment (token or context limit), so never wait until the end of a phase to save.
- At the start of a phase, split it into small tasks as a checklist in `PROGRESS.md`.
- After **each task**: update `PROGRESS.md` (check the box, set **Next step**), then commit both code and progress: `git commit -m "phase N: <task>"`.
- Before a long or risky step, write what you are about to do under **Next step**.
- If unfinished work must be saved, commit it as `wip: <task>` and note what is broken.
- Mark a task done only after verifying it. Never mark untested work as done.
- At the end of a phase, run lint, typecheck, test, and build; record the real results.
- Never put secrets in `PROGRESS.md` or commits.

## 14. PROGRESS.md Template
```markdown
# Progress
Last updated: <date and time>
Current phase: 1 — Setup
Next step: <exact action, file path, command>

## Phases
- [ ] 1 Setup
- [ ] 2 Auth and roles
- [ ] 3 Admin content
- [ ] 4 Exam engine
- [ ] 5 Results and practice
- [ ] 6 Admin reporting
- [ ] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
- [ ] <task>

## Decisions
## Known issues
## Last check results (lint / typecheck / test / build)
```

(Also track phases 9–13 Premium UI / Exam lock / Quality / Light theme, SPA, overlays, motion, and admin SaaS when those are active.)

## 15. Working Style
- Write complete, runnable code: no partial snippets, `TODO`s, or dead buttons.
- Finish one phase before starting the next.
- Report check results honestly.
- Do not delete data or edit old migrations without permission.
- For undecided matters, pick the simplest option and record it under **Decisions**.

## 16. Definition of Done
- Register → exam → submit → result passes E2E on a mobile viewport.
- Tests prove answer keys do not leak, late answers are rejected, and users cannot open others' attempts.
- Tests prove single login role redirects, member blocked from `/admin` with 403, and settings defaults/validation.
- A fresh install works by following `README.md` alone.
- Premium UI applied site-wide (design system, landing/login/member/admin/exam/results) with Indonesian UI copy.
- Exam lock: rules → start → no escape except submit; violations logged; simulation auto-submit at limit; resume after refresh; one device per attempt.
- Playwright covers lock, resume, auto-submit, and mobile viewport; screens reviewed at 375/1440 light+dark.
- Light is the default theme and does not follow the system. Dark is a visitor toggle; admin can change the default.
- In-app navigation uses the App Router without full reloads; header, sidebar, and bottom nav persist; exam questions switch instantly.
- Overlays trap focus and close on back first; exam choice dialogs cannot be dismissed by Esc or the backdrop.
- Motion is transform/opacity only, skipped under reduced motion, and absent as decoration on the exam screen.
- Admin dashboard matches section 7C: grouped shell, overview from aggregated queries, reusable filtered tables with CSV/XLSX/PDF export, soft delete with restore, and last-admin protection. UI text is Indonesian.
- Landing, exam, practice, and result screens match section 10E: one-row header, hero visible without scrolling, compact CBT chrome, and a result summary that fits on a phone.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
