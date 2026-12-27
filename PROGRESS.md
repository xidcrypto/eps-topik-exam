# Progress
Last updated: 2026-12-27 13:25 UTC
Current phase: 3 — Admin content (complete)
Next step: Start Phase 4 — split exam engine tasks (attempt start, server timers, autosave, integrity rules, scoring), then implement.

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
- [x] Content schema migration and package config defaults.
- [x] Shared responsive UI shell, motion utilities, and SEO metadata (sitemap, robots, Open Graph).
- [x] Media upload/storage/serve API with MIME sniffing, size limits, and session checks.
- [x] Admin CRUD for categories, questions (draft/published), packages, and CSV import with preview/errors.
- [x] Sample seed package (20 reading + 20 listening) and Phase 3 verification.

## Decisions
- Phase 1–2 complete. Phase 3 adds admin content plus sitewide responsive UI, CSS motion (respecting prefers-reduced-motion), and SEO foundations.
- Package section order, durations, points, and passing score live in package JSON config (`src/lib/package-config.ts`), never hardcoded in exam logic.
- Media files stay under STORAGE_DIR outside public/; served only via authenticated `/api/media/[id]` with Range support.
- Question text is plain text only (no HTML). CSV import validates per row and never auto-publishes.
- Original sample questions only; listening audio placeholders labeled clearly; listening sample items remain draft until audio is attached.
- Admin sidebar becomes a drawer under the `lg` breakpoint; touch targets stay ≥ 44 px.
- Risky admin deletes use confirm dialogs and write `audit_logs`.
- MIME type is detected from file magic bytes (JPEG/PNG/WebP/MP3/WAV/OGG/M4A); client Content-Type is not trusted.
- Image upload max 5 MB; audio max 20 MB; CSV max 2 MB.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 3 final: lint and typecheck passed.
- Vitest unit: 27 tests passed (includes content/CSV validation).
- Vitest integration: 6 real-MySQL auth tests passed.
- Database check passed: all content tables present, utf8mb4, Hangul/emoji, UTC round-trip.
- Playwright: 4 tests passed at 375px.
- Production build passed (Next.js 16.5.3/Turbopack, standalone). Admin content routes, media/upload APIs, robots, sitemap, opengraph-image included.
- Seed verified: sample package with 20 reading (published) + 20 listening (draft placeholders).
