# Deployment guide (Vercel + Supabase + UploadThing)

This guide has not been exercised against live accounts. Treat the first deployment as a verification run and tick the checklist at the end.

## 1. Supabase
1. Create a project.
2. Run the migrations in order in the SQL editor (or with the Supabase CLI): `supabase/migrations/20260101000001_schema.sql`, `...000002_rls.sql`, `...000003_rpc_and_seed.sql` (seeds the categories only).
3. Authentication → Providers → Email: **disable "Allow new users to sign up"** so nobody can self-register. Create the administrator manually (see [`ADMIN_GUIDE.md`](ADMIN_GUIDE.md)).
4. Authentication → URL configuration: set the site URL to the production domain.
5. Copy the project URL, publishable key and secret key (Project Settings → API).

## 2. UploadThing
Create an app, copy its token (`UPLOADTHING_TOKEN`). Images are served from `<appId>.ufs.sh`, already allowed in `next.config.ts`.

## 3. Vercel
1. Import the repository. Framework preset: Next.js. Build command `npm run build`.
2. Environment variables (Production, plus Preview if wanted, with separate Supabase/UploadThing projects ideally):

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public |
| `SUPABASE_SECRET_KEY` | **server-only**, never prefix with `NEXT_PUBLIC_` |
| `UPLOADTHING_TOKEN` | server-only |
| `NEXT_PUBLIC_APP_URL` | the final domain, e.g. `https://oroworks.com` (used by sitemap, canonical, structured data) |

Do **not** set `ENABLE_DEMO_DATA` in production (it is also ignored when `VERCEL_ENV=production`).
3. Deploy, then add the custom domain and update `NEXT_PUBLIC_APP_URL` and the Supabase site URL.

## 4. Post-deploy checklist
- [ ] `/` loads, hero renders, no console errors.
- [ ] Sign in at `/admin/login` with the admin; a normal Supabase user is rejected.
- [ ] Create a category and a project, upload a cover and a gallery image, add alt text, publish.
- [ ] The project appears on `/work` and its page opens; unpublish hides it.
- [ ] Submit `/contact`; the enquiry shows in the dashboard.
- [ ] `/sitemap.xml` uses the real domain and lists the project; `/robots.txt` disallows `/admin`.
- [ ] Share a project URL in a chat app to check the preview image.
- [ ] Run Lighthouse on `/`, `/work` and `/contact` and review the results.
- [ ] Confirm the service-role/secret key does not appear in any browser network response.

## 5. Rollback
Vercel → Deployments → promote the previous deployment. Database migrations are not automatically reversible: take a Supabase backup before changing the schema.

## 6. Pre-release checks run locally
`npm run typecheck`, `npm run lint`, `npm test`, `npm run test:db`, `npm run test:e2e` (builds and runs the browser suite against the mock Supabase).
