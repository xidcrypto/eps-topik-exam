# Progress
Last updated: 2026-12-27 13:20 UTC
Current phase: 3 — Admin content
Next step: Add content schema migration (categories, media, questions, options, packages, package_questions, audit_logs), then build media services and admin CRUD with responsive UI/SEO.

## Phases
- [x] 1 Setup
- [x] 2 Auth and roles
- [ ] 3 Admin content
- [ ] 4 Exam engine
- [ ] 5 Results and practice
- [ ] 6 Admin reporting
- [ ] 7 Visitors and system
- [ ] 8 Hardening and deploy

## Current phase tasks
- [ ] Content schema migration and package config defaults.
- [ ] Shared responsive UI shell, motion utilities, and SEO metadata (sitemap, robots, Open Graph).
- [ ] Media upload/storage/serve API with MIME sniffing, size limits, and session checks.
- [ ] Admin CRUD for categories, questions (draft/published), packages, and CSV import with preview/errors.
- [ ] Sample seed package (20 reading + 20 listening) and Phase 3 verification.

## Decisions
- Phase 1–2 complete. Phase 3 adds admin content plus sitewide responsive UI, CSS motion (respecting prefers-reduced-motion), and SEO foundations.
- Package section order, durations, points, and passing score live in package JSON config (never hardcoded in exam logic).
- Media files stay under STORAGE_DIR outside public/; served only via authenticated `/api/media/[id]` with Range support.
- Question text is plain text only (no HTML). CSV import validates per row and never auto-publishes.
- Original sample questions only; placeholders labeled clearly when audio is absent.
- Admin sidebar becomes a drawer under the `md` breakpoint; touch targets stay ≥ 44 px.

## Known issues
- None identified.

## Last check results (lint / typecheck / test / build)
- Phase 2 final results retained until Phase 3 verification.
