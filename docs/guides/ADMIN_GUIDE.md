# Admin guide

Only what is implemented in Phase 7 is described here.

## Creating the first administrator
Public sign-up is not offered. In the Supabase dashboard:
1. Authentication → Users → add a user (email + password).
2. In the SQL editor, give that user the admin role:
   `insert into public.profiles (id, email, role) select id, email, 'admin' from auth.users where email = 'you@example.com' on conflict (id) do update set role = 'admin';`
3. Sign in at `/admin/login`.

Anyone without `role = 'admin'` is rejected, even with a valid account.

## Day to day
- **Categories**: add these first; a project needs one. Use Up/Down to set the order shown on the filter bar. A category that still has projects cannot be deleted.
- **Projects**: "New project" creates a draft; you are then taken to its page to upload a cover image and gallery. Leave the slug blank to generate it from the title. Changing a slug changes the public URL. Tick *Published* to show it on `/work`; *Featured* shows it on the homepage.
- **Images**: JPEG, PNG, WebP or AVIF, up to 4 MB. Add alt text for each gallery image. Deleting an image or project removes the stored file only when nothing else uses it.
- **Media**: overview of gallery images; "Scan storage" finds uploaded files that no project uses (e.g. interrupted uploads) so they can be deleted.
- **Enquiries**: messages from `/contact` appear here, newest first, with email/phone links. Set the status (new, contacted, qualified, converted, closed) or delete. There is no email alert yet: check this page regularly.

## Not verified yet
The dashboard was tested against an in-memory Supabase stand-in, not a live project, and image uploads were not run end to end (no UploadThing token). Do a full check with real credentials before going live (see [`ENVIRONMENT_SETUP.md`](../setup/ENVIRONMENT_SETUP.md)).

## Tests
`npm run test:e2e` starts the in-memory Supabase stand-in, builds, and runs the Playwright suite (admin, contact, public, security, accessibility).
