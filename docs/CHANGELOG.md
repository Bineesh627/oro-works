# Changelog

## Phase 1 - Project foundation
- Initialized Next.js 16 (App Router, TypeScript strict, Tailwind v4).
- Added brand tokens, fluid typography, reduced-motion handling.
- Self-hosted Space Grotesk, Inter, JetBrains Mono via `next/font/local` (Google Fonts is unreachable from the build sandbox).
- Created folder structure, `.env.example`, Prettier config.
- Installed: motion, lucide-react, zod, clsx, tailwind-merge, class-variance-authority.
- Added `components.json` for shadcn/ui. Components are not generated yet.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` all pass.

## Phase 2 - Design system and public UI
- Added `src/lib/site.ts` (verified company info, nav links, services). Social links are empty until the client supplies them.
- UI primitives: `Button`/`LinkButton` (primary, outline, ghost), `Container`, `Section`, `SectionHeading`, `Card`.
- `Reveal` scroll animation (Motion, transform/opacity only, respects reduced motion).
- `Navbar`: transparent over hero, blurred after scroll, animated active underline, full-screen mobile menu with contact details, Escape to close, scroll lock.
- `Footer` with tagline, navigation, services, contact details and copyright year.
- Public route-group layout wrapping pages with navbar and footer.
- WhatsApp URL assumes an Indian (+91) number; confirm with the client.
- Placeholder wordmark logo (infinity glyph + text) until the official logo asset is provided.
- Verified: typecheck, lint, build pass. Not yet checked visually in a browser.

## Phase 3 - Immersive homepage
- 3D infinity hero (React Three Fiber): lemniscate tube geometry, metallic blue material with a procedural reflection environment, cyan rim light, particles, intro reveal, pointer and scroll movement on desktop.
- Mobile: fewer particles, no pointer tracking, smaller geometry. Static SVG fallback when WebGL is unavailable. Rendering pauses when the hero is off-screen. Reduced-motion supported.
- Hero text: line-by-line headline reveal, staggered description and CTAs, scroll indicator.
- Homepage sections: Selected Work (shows an empty state until Phase 5 supplies published projects), What We Create (7 services), About, From Idea to Impact timeline (horizontal on desktop, vertical on mobile), animated gradient contact CTA.
- `ProjectCard` component and `PortfolioProject` type for reuse in Phase 4.
- Verified: typecheck, lint, build pass. Headless Chromium render checked at 1440px and 390px: WebGL canvas draws, no horizontal overflow.
- Known: `/work` and `/contact` links return 404 until Phases 4 and 8. Images from UploadThing will need `remotePatterns` in `next.config.ts` (Phase 6).

## Phase 4 - Portfolio
- `/work`: category filter bar (All Projects + categories), URL-synced via `?category=`, animated grid transitions, empty states, 1/2/3-column responsive grid. Filter survives back/forward navigation and deep links; unknown values fall back to All.
- `/work/[slug]`: cover, overview, challenge, creative solution, deliverables, tools, gallery, previous/next/back navigation, related projects, contact CTA. Every narrative field is optional; empty sections are omitted.
- Gallery: lazy-loaded thumbnails, full-width + two-up layout, lightbox with keyboard (arrows, Escape), swipe, focus return, body scroll lock.
- Data layer `src/features/projects/queries.ts` (signatures stay stable for Phase 5). Until Supabase is connected it returns nothing, unless `ENABLE_DEMO_DATA=true` (ignored on Vercel production), which serves labelled demo projects with a visible "Demo data" badge.
- Homepage Selected Work now reads featured projects through the same data layer.
- With no published projects, `/work/[slug]` prerenders a placeholder slug that shows not-found (Cache Components requires at least one static param).
- Verified: typecheck, lint, build pass with and without demo data. 28 browser checks pass (filters, URL sync, back navigation, deep links, lightbox keyboard/swipe/focus, sparse project, not-found, mobile overflow).
- Known: a never-seen unknown slug returns 200 with `noindex` on its first request, then a cached 404 (Next.js Cache Components behaviour). Phase 5 database reads must use caching ("use cache") to keep project pages prerenderable.

## Phase 5 - Supabase foundation
- Migrations: schema (5 tables, constraints, indexes, triggers), RLS with explicit privilege grants, atomic reorder functions, category seed.
- No public insert policy on `enquiries` (server inserts with the secret key after validation and rate limiting in Phase 8).
- Clients: browser (publishable key), server (cookie session), public (stateless anon, safe in `"use cache"`), admin (secret key, `server-only`).
- `lib/authorization/admin.ts`: `getAdmin`, `requireAdmin` (pages), `assertAdmin` (actions). Verifies the session with Supabase Auth, then checks `profiles.role`.
- `src/proxy.ts`: refreshes the session for `/admin/*` and redirects signed-out visitors away from `/admin/dashboard`.
- Public queries now read published rows from Supabase, cached with tags `projects` and `categories` (1 hour). Demo mode still takes precedence when enabled. A failed read throws instead of caching an empty result.
- `/work` now server-renders the project list and crawlable category links before the interactive filter hydrates.
- Tests: `npm run test:db` (38 checks on real Postgres via PGlite with Supabase roles emulated). Browser suite still 28/28. Verified build with no config, demo data, and a mock Supabase REST server.
- Not verified: a live Supabase project (no credentials), Supabase Auth login (Phase 7 adds the login UI). `/admin/login` returns 404 until Phase 7.

## Phase 6 - UploadThing media
- File router: `projectCover` (1 file) and `projectGallery` (up to 10); JPEG, PNG, WebP, AVIF, 4 MB each, no SVG. Admin-only via `assertAdmin`; unauthorized requests get 403 before any upload URL is issued.
- Route handler `/api/uploadthing` returns 503 when `UPLOADTHING_TOKEN` is missing instead of crashing.
- `ImageUploader` component: file picker and drag-and-drop, type/size checks, client-side downscale (2400 px, WebP), progress bar, error messages.
- Server actions for media records (attach gallery, set/remove cover, alt text, delete, reorder). Files are deleted from UploadThing only when no project cover or gallery row still references the key; if the reference check fails the file is kept. Uploaded files are cleaned up if recording them fails.
- URL validation: UploadThing HTTPS URLs with a matching key, pinned to this app's `<appId>.ufs.sh` host when a token is set.
- `next.config.ts`: `next/image` allows `*.ufs.sh` and `utfs.io`; AVIF/WebP output.
- Tests: Vitest unit tests (27: validation, resize math, action behaviour with mocked database and UploadThing). `npm test`.
- Verified: typecheck, lint, build; live route checks (503 unconfigured, config lists only the four image types, 403 unauthenticated).
- Not verified: an actual upload to UploadThing (no token) and the uploader in a browser; Phase 7 provides the screens that use it.
- Dev dependency note: `@types/node` raised to 22 to satisfy Vitest 5.

## Phase 7 - Admin dashboard
- `/admin/login`: email + password via Supabase Auth. Only accounts with `profiles.role = 'admin'` get in; others are signed out and see the same generic error. No public registration.
- `/admin/dashboard` (gated in the layout by `requireAdmin()`, plus the `proxy.ts` redirect, plus RLS): overview with real counts and recent items; projects (list, create, edit, publish/unpublish, feature, delete, cover and gallery management with alt text and reordering); categories (create, edit, reorder, delete blocked while in use); media library with an unused-file scanner; enquiries (status, delete). All admin routes are `noindex`.
- Shared `runAction` helper (`src/lib/actions`) so every action returns friendly errors and never leaks internals.
- Server reads and actions now call `connection()` so session handling never runs at build time.
- Tests: 44 unit tests (new: auth, project/category/enquiry actions, slug and list normalisation); `e2e/admin.py` runs 38 browser checks against `e2e/mock-supabase.mjs` (in-memory Supabase REST/Auth stand-in); `npm run test:db` still 38/38.
- Known limitations: no draft preview page (publish, then use "View live"); uploads were not exercised in a browser (no UploadThing token); after publishing, the very first request for that project URL can still return a stale 404 once (second request is correct); the mock Supabase does not enforce RLS (that is covered by the PGlite test).

## Phase 8 - Contact and SEO
- `/contact`: accessible form (labels, `aria-invalid`/`aria-describedby`, focus on first error), required name, business name, email, phone, service, message; optional budget (INR ranges). Contact details come from the verified company data.
- `POST /api/contact`: Zod validation, honeypot, minimum fill time, same-origin check, body-size cap, per-IP, per-email and global rate limits, insert with the server-only secret key. See [`API_DOCUMENTATION.md`](reference/API_DOCUMENTATION.md).
- SEO: `robots.txt` (disallows `/admin` and `/api/`), `sitemap.xml` (static pages + published projects only), canonical URLs, Open Graph and Twitter metadata, generated brand image (`/opengraph-image`), project pages use their real cover image, Organization JSON-LD containing only verified facts (no ratings, reviews or social links).
- `/work` and `/contact` now have a proper `<h1>` (previously `<h2>`).
- Tests: 68 unit tests (new: contact schema, rate limiter, request helpers, route handler); `e2e/contact.py` 24 browser checks; `e2e/admin.py` 38/38.
- Known limitations: the in-memory per-IP limiter is per serverless instance (the database limits are the shared backstop); no email notification or CAPTCHA; the JSON-LD phone assumes +91 like the WhatsApp link (confirm with the client); set `NEXT_PUBLIC_APP_URL` to the real domain or sitemap/canonical URLs will point at localhost.

## Phase 9 - Testing, hardening and deployment docs
- Playwright suite (`npm run test:e2e`, 37 tests): public site, admin flows, contact form and API protections, security (auth gates, headers, upload endpoint, secret key absent from client bundles) and axe-core WCAG 2.1 A/AA audits of every public page and the admin screens (no violations). Replaces the earlier ad-hoc Python scripts.
- Security headers (nosniff, frame denial, referrer policy, permissions policy, HSTS); `X-Powered-By` removed.
- Measured locally (software rendering, uncompressed): CLS 0 on all pages; JS payload about 0.7-0.8 MB raw on inner pages and 1.7 MB on the home page (3D scene). Real-device Lighthouse numbers are not available yet.
- Docs added: [`PROJECT_OVERVIEW.md`](overview/PROJECT_OVERVIEW.md), [`ARCHITECTURE.md`](overview/ARCHITECTURE.md), [`DEPLOYMENT_GUIDE.md`](guides/DEPLOYMENT_GUIDE.md).
- Not done: live Supabase/UploadThing verification, CSP header, bundle-size optimisation (the contact page ships the form validation library and shared layout code).

## Admin loading performance
- Admin pages now render their shell (sidebar, heading, buttons) immediately and stream the database-backed content in behind skeleton loaders (`components/admin/skeletons.tsx`).
- The admin check (`requireAdmin`) still runs before any page content is rendered; client navigations only re-render the page segment.
- Removed the `instant = false` workaround from dashboard pages; Suspense boundaries now satisfy Next.js navigation validation.
- Skeletons improve perceived speed; real latency still depends on matching the Vercel function region to the Supabase region.

## Public site: mobile and motion pass
- Mobile: tighter section spacing, full-width hero/CTA/"View All" buttons, two-column footer, tap-press feedback on buttons and cards, sticky bottom quick-action bar (Call / WhatsApp / Start a project) shown after scrolling, hidden on /contact.
- Motion: scroll progress bar, page fade between routes, services ticker ribbon, hero glow orbs and drifting grid, shimmering "Impact." text, pointer-follow glow cards, directional reveals (left/right/scale), pulsing process step markers.
- All motion is disabled under `prefers-reduced-motion`. No new dependencies.
- Sections clip horizontal overflow so slide-in animations never cause sideways scrolling on phones (caught by the overflow e2e tests).

## Hero: real ORO WORKS logo in 3D
- Replaced the generic infinity tube with the supplied ORO WORKS logo mark: the artwork was traced into a vector outline (`components/hero/logo-shape.json`) and extruded with a bevel in Three.js. The front face is textured with the original artwork (`public/images/oro-logo-mark.webp`, transparent background) so colours match the logo.
- The logo swings gently (never showing the back face) and follows the pointer on desktop; the non-WebGL fallback is the same logo as a flat image.
