# Environment setup

Copy `.env.example` to `.env.local`. Never commit real credentials.

| Variable | Where to get it | Needed from |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard > Project Settings > API | Phase 5 (portfolio reads, admin) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Same page (publishable key) | Phase 5 |
| `SUPABASE_SECRET_KEY` | Same page (secret key). Server only, never in the browser | Phase 5 |
| `UPLOADTHING_TOKEN` | UploadThing dashboard > your app > API Keys | Phase 6 |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` locally; production domain on Vercel | Phase 1 |

Use separate values for production in Vercel project settings.

## Demo data (development only)

Set `ENABLE_DEMO_DATA=true` in `.env.local` to preview the portfolio with clearly labelled placeholder projects. It is ignored when `VERCEL_ENV=production`. Leave it unset otherwise.

## Behaviour without credentials

If the Supabase variables are not set, the public site still builds and runs; the portfolio is simply empty. `SUPABASE_SECRET_KEY` is only needed for the contact form (Phase 8) and must be set as a server-only variable (never prefixed `NEXT_PUBLIC_`).

## UploadThing

1. Create an app at uploadthing.com.
2. Open the app's **API Keys** page and copy the token into `UPLOADTHING_TOKEN` (server-only; do not prefix it with `NEXT_PUBLIC_`).
3. Without the token the site still runs; `/api/uploadthing` answers `503` and uploads are unavailable.
4. Uploaded images are served from `<appId>.ufs.sh`; `next.config.ts` already allows that host for `next/image`.

## Troubleshooting: "Sign-in is not available: missing … in the server environment"
The server cannot see the Supabase variables. Check that:
- the file is named `.env.local` (or `.env`) and sits in the project root, next to `package.json`;
- the names are exact: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the older `NEXT_PUBLIC_SUPABASE_ANON_KEY` also works), with no quotes or spaces around `=`;
- the values are not empty;
- you **restarted** `npm run dev` after editing the file.
The message names whichever variable is missing.
