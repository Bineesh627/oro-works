# ORO WORKS

Futuristic creative agency portfolio. Next.js (App Router) + Supabase + UploadThing, hosted on Vercel.

> Tagline: Think Original. Create Impact.

## Status

Phases 1-9 are implemented: foundation, design system, 3D homepage, portfolio, the Supabase database layer, UploadThing media handling, the admin dashboard, the contact form (`/contact`, `/api/contact`) and SEO files (sitemap, robots, social sharing metadata, structured data). **Not yet done:** a live-environment deployment and a Lighthouse run on the real site (see [`DEPLOYMENT_GUIDE.md`](guides/DEPLOYMENT_GUIDE.md)). **Not yet verified:** against a live Supabase project and a real UploadThing account (no credentials were available); see [`ADMIN_GUIDE.md`](guides/ADMIN_GUIDE.md). See [`CHANGELOG.md`](CHANGELOG.md).

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in values later; not needed for Phase 1
npm run dev
```

Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `format`, `test` (unit tests), `test:db` (database/RLS tests), `test:e2e` (Playwright browser suite incl. accessibility, against a mock Supabase).

Docs (full index in [`README.md`](README.md)): [`PROJECT_OVERVIEW.md`](overview/PROJECT_OVERVIEW.md), [`ARCHITECTURE.md`](overview/ARCHITECTURE.md), [`DEPLOYMENT_GUIDE.md`](guides/DEPLOYMENT_GUIDE.md), [`ADMIN_GUIDE.md`](guides/ADMIN_GUIDE.md), [`API_DOCUMENTATION.md`](reference/API_DOCUMENTATION.md), [`DATABASE_SCHEMA.md`](setup/DATABASE_SCHEMA.md), [`ENVIRONMENT_SETUP.md`](setup/ENVIRONMENT_SETUP.md).

See [`DATABASE_SCHEMA.md`](setup/DATABASE_SCHEMA.md) to set up Supabase.

## Implemented so far

- Next.js 16 App Router, TypeScript strict, Tailwind CSS v4
- Brand design tokens and fluid type scale in `src/app/globals.css`
- Self-hosted fonts (Space Grotesk, Inter, JetBrains Mono) in `src/fonts`
- Feature-oriented folder structure per the master prompt
- `.env.example`, Prettier, ESLint

See [`ENVIRONMENT_SETUP.md`](setup/ENVIRONMENT_SETUP.md) for credentials.
