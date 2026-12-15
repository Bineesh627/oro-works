# Architecture

## Stack
Next.js 16 (App Router, Cache Components), TypeScript strict, Tailwind CSS v4, Motion, React Three Fiber, Supabase (Postgres + Auth), UploadThing, Zod, Vitest, Playwright. Hosted on Vercel.

## Folder layout
- `src/app/(public)`: public pages (`/`, `/work`, `/work/[slug]`, `/contact`) sharing the navbar/footer layout.
- `src/app/admin`: login and the dashboard. `admin/dashboard/layout.tsx` is the authoritative gate.
- `src/app/api`: `contact` (public form endpoint) and `uploadthing` (admin-only upload route).
- `src/features/*`: data access and server actions per domain (projects, categories, media, enquiries, auth, admin queries).
- `src/components/*`: UI by area (hero, portfolio, admin, ...). `src/lib/*`: config, validation schemas, Supabase clients, authorization, utilities.
- `supabase/migrations`: schema, RLS policies, RPCs and seed. `supabase/tests`: database tests.
- `e2e/`: Playwright specs and an in-memory Supabase stand-in.

## Rendering and caching
Public portfolio reads use `"use cache"` with tags `projects` / `categories` through a stateless anon Supabase client. Admin mutations call `updateTag(...)` so changes appear immediately. Anything that reads cookies or the clock (admin pages, session handling) calls `connection()` and renders per request inside `<Suspense>`. Unknown project slugs render a 404; the first request after publishing a brand-new slug can still be stale once (see [`CHANGELOG.md`](../CHANGELOG.md)).

## Supabase clients
| Client | Used for | Key |
| --- | --- | --- |
| browser | not used for data today | publishable |
| server (cookies) | admin reads/writes as the signed-in user (RLS applies) | publishable + user session |
| public (stateless) | cached public reads | publishable |
| admin | server-only contact insert | secret key (never sent to the browser) |

## Security model (layers)
1. `src/proxy.ts` refreshes the session and redirects signed-out visitors away from `/admin/dashboard`.
2. `requireAdmin()` in the dashboard layout checks `auth.getUser()` then `profiles.role = 'admin'`.
3. Every server action starts with `assertAdmin()` and validates input with Zod.
4. Postgres RLS: anonymous users read only categories, published projects and their media; admins manage everything; `enquiries` has no public insert policy (the server inserts with the secret key); profiles are readable by their owner only; role escalation is blocked.
5. Uploads: admin-only middleware, image types only, size caps; files are deleted only when no row references them.
6. Contact endpoint: validation, honeypot, minimum fill time, same-origin check, size cap, per-IP and database-backed rate limits.
7. Headers: `nosniff`, frame denial, referrer policy, permissions policy, HSTS. No Content-Security-Policy yet (see limitations).

## Known limitations
- No CSP header (Next.js inline scripts and the 3D scene need a nonce-based policy, not yet designed).
- Per-IP rate limiting is per serverless instance; the database limits are shared.
- No email notifications, no CAPTCHA, no draft preview page.
- Verified only against an in-memory Supabase stand-in, PGlite (for RLS) and a faked UploadThing; not against live services.
